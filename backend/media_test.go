package main

import (
	"bytes"
	"errors"
	"io/fs"
	"mime/multipart"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
	"time"

	"github.com/DATA-DOG/go-sqlmock"
)

const svgSample = `<?xml version="1.0"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 32 24">
 <defs><linearGradient id="color"><stop stop-color="red"/></linearGradient><path id="p" d="M1 2L3 4"/></defs>
 <style>.brand {fill: url(#color)}</style>
 <use class="brand" xlink:href="#p"><animateTransform attributeName="transform" type="rotate" dur="1s" values="0;360"/></use>
</svg>`

func uploadRequest(t *testing.T, s *session, route, name, body string, fields map[string]string) *http.Request {
	t.Helper()
	var buf bytes.Buffer
	form := multipart.NewWriter(&buf)
	part, err := form.CreateFormFile("file", name)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = part.Write([]byte(body)); err != nil {
		t.Fatal(err)
	}
	for key, v := range fields {
		if err = form.WriteField(key, v); err != nil {
			t.Fatal(err)
		}
	}
	if err = form.Close(); err != nil {
		t.Fatal(err)
	}
	r := request("POST", route, buf.String(), s)
	r.Header.Set("Content-Type", form.FormDataContentType())
	return r
}

func TestSVGUploadReadAndDelete(t *testing.T) {
	a, m := fixture(t)
	s := sessionFixture(a)
	expectAuth(m)
	m.ExpectExec("INSERT INTO gallery_image").WithArgs("logo.SVG", "logo.SVG", true, "image/svg+xml", len(svgSample), 32, 24, sqlmock.AnyArg(), 7).WillReturnResult(sqlmock.NewResult(91, 1))
	r := uploadRequest(t, s, "/api/admin/images", "logo.SVG", svgSample, map[string]string{"shown": "true", "width": "32", "height": "24"})
	result := data[struct {
		ID          int64
		DownloadURL string
	}](t, send(t, a, r, 200))
	if result.ID != 91 || !regexp.MustCompile(`^/i/\d{4}/\d{2}/\d{2}/[a-f0-9]{6}\.svg$`).MatchString(result.DownloadURL) {
		t.Fatal(result)
	}
	read := send(t, a, request("GET", result.DownloadURL, "", nil), 200)
	if read.Body.String() != svgSample || read.Header().Get("Content-Type") != "image/svg+xml" || read.Header().Get("X-Content-Type-Options") != "nosniff" || !strings.Contains(read.Header().Get("Content-Security-Policy"), "sandbox") {
		t.Fatal(read.Header())
	}
	key := strings.TrimPrefix(result.DownloadURL, "/i/")
	for _, rollback := range []bool{true, false} {
		expectAuth(m)
		m.ExpectBegin()
		m.ExpectQuery("SELECT storage_key FROM gallery_image WHERE id=. FOR UPDATE").WithArgs(91).WillReturnRows(sqlmock.NewRows([]string{"storage_key"}).AddRow(key))
		m.ExpectExec("DELETE FROM gallery_image WHERE id=").WithArgs(91).WillReturnResult(sqlmock.NewResult(0, 1))
		commit := m.ExpectCommit()
		status, after := 200, 404
		if rollback {
			commit.WillReturnError(errors.New("commit failed"))
			status, after = 500, 200
		}
		send(t, a, request("DELETE", "/api/admin/images/91", "", s), status)
		send(t, a, request("GET", result.DownloadURL, "", nil), after)
	}
}

func TestRejectActiveOrMalformedSVG(t *testing.T) {
	if err := validateSVG(strings.NewReader("\ufeff" + svgSample)); err != nil {
		t.Fatal("valid UTF-8 SVG with BOM rejected", err)
	}
	for _, doc := range []string{
		"", "<html/>", "<svg>", "<svg/>", svgSample + svgSample,
		`<?xml version="1.0"?>` + svgSample,
		`<svg xmlns="http://www.w3.org/2000/svg" width="16" width="32"/>`,
		`<!DOCTYPE svg>` + svgSample, `<?xml-stylesheet href="style.css"?>` + svgSample,
		`<svg xmlns="http://www.w3.org/2000/svg" onload="void(0)"/>`,
		`<svg xmlns="http://www.w3.org/2000/svg"><foreignObject/></svg>`,
		`<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>`,
		strings.Replace(svgSample, "#p", "https://example.org/file", 1),
		strings.Replace(svgSample, "url(#color)", "url(https://example.org/file)", 1),
		strings.Replace(svgSample, "url(#color)", "url(&#104;ttps://example.org/)", 1),
		strings.Replace(svgSample, `attributeName="transform"`, `attributeName="href"`, 1),
	} {
		if validateSVG(strings.NewReader(doc)) == nil {
			t.Fatalf("accepted %s", doc)
		}
	}
}

func TestInvalidUploadAndInsertFailureLeaveNoMedia(t *testing.T) {
	a, m := fixture(t)
	s := sessionFixture(a)
	for _, name := range []string{"logo.png", "logo.svg", "logo.html"} {
		expectAuth(m)
		send(t, a, uploadRequest(t, s, "/api/admin/images", name, "<html/>", nil), 400)
	}
	expectAuth(m)
	m.ExpectExec("INSERT INTO gallery_image").WithArgs("logo.svg", "logo.svg", false, "image/svg+xml", len(svgSample), 0, 0, sqlmock.AnyArg(), 7).WillReturnError(errors.New("write failed"))
	send(t, a, uploadRequest(t, s, "/api/admin/images", "logo.svg", svgSample, nil), 500)
	a.cfg.requestMax = 100
	expectAuth(m)
	send(t, a, uploadRequest(t, s, "/api/admin/images", "logo.svg", svgSample, nil), 413)
	if err := fs.WalkDir(a.root.FS(), ".", func(p string, d fs.DirEntry, e error) error {
		if e == nil && !d.IsDir() {
			t.Errorf("orphan %s", p)
		}
		return e
	}); err != nil {
		t.Fatal(err)
	}
}

func TestLegacyMediaAndStoredFiles(t *testing.T) {
	a, m := fixture(t)
	s := sessionFixture(a)
	for _, k := range []string{"gallery/old.svg", "files/old.pdf"} {
		if err := a.root.MkdirAll(filepath.Dir(k), 0750); err != nil {
			t.Fatal(err)
		}
		if err := a.root.WriteFile(k, []byte("fixture"), 0600); err != nil {
			t.Fatal(err)
		}
	}
	send(t, a, request("GET", "/i/old.svg", "", nil), 200)
	w := send(t, a, request("GET", "/f/old.pdf", "", nil), 200)
	if !strings.HasPrefix(w.Header().Get("Content-Disposition"), "attachment") {
		t.Fatal(w.Header())
	}
	outside := filepath.Join(t.TempDir(), "outside.svg")
	if err := os.WriteFile(outside, []byte("private"), 0600); err != nil {
		t.Fatal(err)
	}
	if err := a.root.Symlink(outside, "outside.svg"); err != nil {
		t.Fatal(err)
	}
	send(t, a, request("GET", "/i/outside.svg", "", nil), 404)
	send(t, a, request("GET", "/i/%2e%2e/outside.svg", "", nil), 404)
	expectAuth(m)
	m.ExpectExec("INSERT INTO stored_file").WithArgs("doc.zip", "zip", "application/octet-stream", 3, sqlmock.AnyArg(), 7).WillReturnResult(sqlmock.NewResult(55, 1))
	link := data[struct{ DownloadURL string }](t, send(t, a, uploadRequest(t, s, "/api/admin/files", "doc.zip", "zip", nil), 200))
	if !strings.HasPrefix(link.DownloadURL, "/f/") {
		t.Fatal(link)
	}
	r := request("GET", link.DownloadURL, "", nil)
	r.Header.Set("Range", "bytes=0-1")
	if res := send(t, a, r, 206); res.Body.String() != "zi" {
		t.Fatal(res.Body)
	}
	expectAuth(m)
	m.ExpectQuery("FROM stored_file WHERE id < .* ORDER BY id DESC").WithArgs(100, 33).WillReturnRows(sqlmock.NewRows([]string{"id", "name", "ext", "type", "size", "key", "uid", "time"}).AddRow(55, "doc.zip", "zip", "application/zip", 3, "files/old.zip", 7, time.Now()))
	files := data[page[storedFile]](t, send(t, a, request("GET", "/api/admin/files?cursor=100", "", s), 200))
	if len(files.Items) != 1 || files.Items[0].URL != "/f/old.zip" {
		t.Fatal(files)
	}
}

func TestGalleryPaginationAndVisibility(t *testing.T) {
	a, m := fixture(t)
	now := time.Now()
	rows := func() *sqlmock.Rows {
		return sqlmock.NewRows([]string{"id", "original", "name", "shown", "type", "size", "width", "height", "key", "author", "time", "tag"})
	}
	m.ExpectQuery(`FROM gallery_image g WHERE g.id=\? AND g.shown=\?.*g.shown=\?.*ORDER BY display_name ASC,id ASC LIMIT \?.*LEFT JOIN gallery_image_tag`).
		WithArgs(7, true, true, "旅行", "夜", "夜", "夜", 2).
		WillReturnRows(rows().AddRow(9, "img.svg", "夜", true, "image/svg+xml", 45, 16, 20, "gallery/one.svg", 7, now, "旅行").AddRow(9, "img.svg", "夜", true, "image/svg+xml", 45, 16, 20, "gallery/one.svg", 7, now, "春天").AddRow(44, "b.webp", "春", true, "image/webp", 100, 2, 2, "b.webp", 7, now, nil))
	p := data[page[imageItem]](t, send(t, a, request("GET", "/api/public/gallery-images?cursor=7&tag=旅行&q=夜&shown=false&sort=title&limit=1", "", nil), 200))
	if !p.More || p.Next == nil || *p.Next != 9 || len(p.Items) != 1 || len(p.Items[0].Tags) != 2 || p.Items[0].URL != "/i/one.svg" {
		t.Fatalf("%+v", p)
	}
	m.ExpectQuery(`WHERE g.id=\? AND g.shown=1`).WithArgs(3).WillReturnRows(rows())
	send(t, a, request("GET", "/api/public/gallery-images/3", "", nil), 404)
	m.ExpectQuery(`WHERE g.id=\? AND g.shown=1`).WithArgs(9).WillReturnRows(rows().AddRow(9, "img.svg", "夜", true, "image/svg+xml", 45, 16, 20, "one.svg", 7, now, nil))
	send(t, a, request("GET", "/api/public/gallery-images/9", "", nil), 200)
	m.ExpectQuery("SELECT DISTINCT .*g.shown=1").WillReturnRows(sqlmock.NewRows([]string{"tag"}))
	send(t, a, request("GET", "/api/public/gallery-images/tags", "", nil), 200)
	for _, sort := range []string{"newest", "oldest", "title"} {
		for _, visible := range []string{"", "true", "false"} {
			for _, cursor := range []string{"", "17"} {
				for _, tag := range []string{"", "A"} {
					for _, term := range []string{"", "B"} {
						q, args, limit, err := imageQuery(url.Values{"sort": {sort}, "shown": {visible}, "cursor": {cursor}, "tag": {tag}, "q": {term}, "limit": {"500"}}, false)
						if err != nil || strings.Count(q, "?") != len(args) || limit != 48 {
							t.Fatal(q, args, err)
						}
					}
				}
			}
		}
	}
}

func TestMetadataPatch(t *testing.T) {
	a, m := fixture(t)
	s := sessionFixture(a)
	for _, tags := range []string{"", `,"tags":[]`, `,"tags":[" 夜 ", "夜", "Spring"]`} {
		expectAuth(m)
		m.ExpectBegin()
		m.ExpectExec("UPDATE gallery_image SET display_name=").WithArgs("作品", nil, 7).WillReturnResult(sqlmock.NewResult(0, 1))
		if tags != "" {
			m.ExpectExec("DELETE FROM gallery_image_tag").WithArgs(7).WillReturnResult(sqlmock.NewResult(0, 1))
		}
		if strings.Contains(tags, "Spring") {
			m.ExpectExec("INSERT INTO gallery_image_tag").WithArgs(7, "夜", 0, 7, "Spring", 1).WillReturnResult(sqlmock.NewResult(0, 2))
		}
		m.ExpectCommit()
		send(t, a, request("PATCH", "/api/admin/images/7", `{"displayName":"作品"`+tags+"}", s), 200)
	}
}

// Preserve existing raster formats when their file signature matches, even
// when the multipart client supplied application/octet-stream.
func TestRasterUploads(t *testing.T) {
	a, m := fixture(t)
	s := sessionFixture(a)
	a.cfg.images = csv("jpg,jpeg,png,gif,webp,bmp")
	for _, item := range []struct{ ext, signature, mime string }{
		{"jpg", "\xff\xd8\xff", "image/jpeg"},
		{"jpeg", "\xff\xd8\xff", "image/jpeg"},
		{"png", "\x89PNG\r\n\x1a\n", "image/png"},
		{"gif", "GIF89a", "image/gif"},
		{"webp", "RIFF\x10\x00\x00\x00WEBPVP8X", "image/webp"},
		{"bmp", "BM", "image/bmp"},
	} {
		name := "existing." + item.ext
		expectAuth(m)
		m.ExpectExec("INSERT INTO gallery_image").WithArgs(name, name, false, item.mime, len(item.signature), 0, 0, sqlmock.AnyArg(), 7).WillReturnResult(sqlmock.NewResult(18, 1))
		r := uploadRequest(t, s, "/api/admin/images", name, item.signature, nil)
		result := data[struct{ DownloadURL string }](t, send(t, a, r, 200))
		w := send(t, a, request("GET", result.DownloadURL, "", nil), 200)
		if w.Header().Get("Content-Type") != item.mime || w.Body.String() != item.signature {
			t.Fatalf("%s image did not round-trip", item.ext)
		}
	}
	expectAuth(m)
	w := send(t, a, uploadRequest(t, s, "/api/admin/images", "logo.svg", svgSample, nil), 400)
	if !strings.Contains(w.Body.String(), "IMAGE_EXTENSION_NOT_ALLOWED") {
		t.Fatal("an explicit extension allowlist must be respected")
	}
}
