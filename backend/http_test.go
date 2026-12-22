package main

import (
	"bytes"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/go-sql-driver/mysql"
	"golang.org/x/crypto/bcrypt"
)

func fixture(t *testing.T) (*app, sqlmock.Sqlmock) {
	t.Helper()
	db, m, err := sqlmock.New()
	if err != nil {
		t.Fatal(err)
	}
	root, err := os.OpenRoot(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if err := m.ExpectationsWereMet(); err != nil {
			t.Error(err)
		}
		root.Close()
		db.Close()
	})
	c := config{mysql: mysql.NewConfig(), images: csv("png,jpg,svg,webp"), files: csv("zip,pdf"), imageMax: 1 << 20, fileMax: 3 << 20, requestMax: 4 << 20, sameSite: http.SameSiteLaxMode, origins: csv("https://nobeta.cn")}
	return newApp(c, db, root), m
}

func request(method, path, body string, s *session) *http.Request {
	r := httptest.NewRequest(method, path, strings.NewReader(body))
	if s != nil {
		r.AddCookie(&http.Cookie{Name: cookieName, Value: s.id})
		r.Header.Set("X-CSRF-TOKEN", s.csrf)
	}
	return r
}

func send(t *testing.T, a *app, r *http.Request, status int) *httptest.ResponseRecorder {
	t.Helper()
	w := httptest.NewRecorder()
	a.routes().ServeHTTP(w, r)
	if w.Code != status {
		t.Fatalf("%s %s got %d, want %d: %s", r.Method, r.URL.Path, w.Code, status, w.Body.String())
	}
	return w
}

func data[T any](t *testing.T, w *httptest.ResponseRecorder) T {
	t.Helper()
	var body struct {
		Success bool
		Code    string
		Data    T
	}
	if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil || !body.Success || body.Code != "SUCCESS" {
		t.Fatal(w.Body.String(), err)
	}
	return body.Data
}

func sessionFixture(a *app) *session {
	s := &session{id: randomID(), csrf: randomID(), adminID: 7, expires: time.Now().Add(time.Hour)}
	a.sessions.entries[s.id] = s
	return s
}

func expectAuth(m sqlmock.Sqlmock) {
	m.ExpectQuery("SELECT id,username,display_name FROM admin_user WHERE id=. AND enabled=1").WithArgs(7).WillReturnRows(adminRow())
}

func adminRow() *sqlmock.Rows {
	return sqlmock.NewRows([]string{"id", "username", "display_name"}).AddRow(7, "owner", "Nobeta")
}

func TestLocalAuth(t *testing.T) {
	a, m := fixture(t)
	send(t, a, request("GET", "/api/admin/auth/me", "", nil), 401)
	csrf := send(t, a, request("GET", "/api/admin/auth/csrf", "", nil), 200)
	cookie := csrf.Result().Cookies()[0]
	if !cookie.HttpOnly || cookie.SameSite != http.SameSiteLaxMode {
		t.Fatal(cookie)
	}
	values := data[map[string]string](t, csrf)
	if values["headerName"] != "X-CSRF-TOKEN" || values["token"] == "" {
		t.Fatal(values)
	}
	s := &session{id: cookie.Value, csrf: values["token"]}
	send(t, a, request("POST", "/api/admin/auth/login", "", nil), 403)
	hash, err := bcrypt.GenerateFromPassword([]byte("sample-password"), bcrypt.MinCost)
	if err != nil {
		t.Fatal(err)
	}
	expectLogin := func() {
		m.ExpectQuery("SELECT id,username,display_name,password_hash,enabled").WithArgs("owner").WillReturnRows(sqlmock.NewRows([]string{"id", "username", "display_name", "password_hash", "enabled"}).AddRow(7, "owner", "Nobeta", string(hash), true))
	}
	expectLogin()
	send(t, a, request("POST", "/api/admin/auth/login", `{"username":"owner","password":"wrong"}`, s), 401)
	expectLogin()
	login := send(t, a, request("POST", "/api/admin/auth/login", `{"username":"owner","password":"sample-password"}`, s), 200)
	newID := login.Result().Cookies()[0].Value
	if newID == cookie.Value || data[admin](t, login).ID != 7 {
		t.Fatal("login must rotate session")
	}
	send(t, a, request("GET", "/api/admin/auth/me", "", s), 401)
	s.id = newID
	expectAuth(m)
	send(t, a, request("GET", "/api/admin/auth/me", "", s), 200)
	send(t, a, request("POST", "/api/admin/auth/logout", "", s), 403)
	s.csrf = data[map[string]string](t, send(t, a, request("GET", "/api/admin/auth/csrf", "", s), 200))["token"]
	expectAuth(m)
	send(t, a, request("POST", "/api/admin/auth/logout", "", s), 200)
	send(t, a, request("GET", "/api/admin/auth/me", "", s), 401)
}

func TestAdminExpiryAndRevocation(t *testing.T) {
	a, m := fixture(t)
	s := sessionFixture(a)
	s.expires = time.Now().Add(-time.Second)
	send(t, a, request("GET", "/api/admin/images", "", s), 401)
	s = sessionFixture(a)
	m.ExpectQuery("FROM admin_user WHERE id=. AND enabled=1").WithArgs(7).WillReturnRows(sqlmock.NewRows([]string{"id", "username", "display_name"}))
	send(t, a, request("GET", "/api/admin/auth/me", "", s), 401)
	if a.sessions.entries[s.id] != nil {
		t.Fatal("session persisted after admin disabled")
	}
	for _, p := range []string{"guides", "guides/42", "files", "images", "images/tags"} {
		send(t, a, request("GET", "/api/admin/"+p, "", nil), 401)
	}
}

func TestBootstrapAndConfig(t *testing.T) {
	a, m := fixture(t)
	t.Setenv("NOSHOW_DATASOURCE_URL", "jdbc:mysql://mysql:3306/noshow?serverTimezone=Asia/Shanghai&useSSL=false")
	t.Setenv("NOSHOW_SSO_ENABLED", "false")
	t.Setenv("NOSHOW_INIT_ADMIN_ENABLED", "true")
	t.Setenv("NOSHOW_UPLOAD_IMAGE_ALLOWED_EXTENSIONS", "")
	c, err := loadConfig()
	if err != nil || c.mysql.Addr != "mysql:3306" || !c.mysql.ClientFoundRows || c.mysql.DBName != "noshow" || !c.images["svg"] {
		t.Fatal("configuration", err)
	}
	if _, err = mysql.NewConnector(c.mysql); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(c.mysql.FormatDSN(), "charset=utf8mb4") || c.mysql.Params["charset"] != "" {
		t.Fatal("utf8mb4 must be configured as a connection charset, not a SQL variable")
	}
	c.password = "temporary-bootstrap"
	for _, exists := range []bool{false, true} {
		m.ExpectQuery("SELECT EXISTS").WillReturnRows(sqlmock.NewRows([]string{"exists"}).AddRow(exists))
		if !exists {
			m.ExpectExec("INSERT INTO admin_user").WithArgs(c.username, sqlmock.AnyArg(), c.displayName).WillReturnResult(sqlmock.NewResult(1, 1))
		}
		if err = bootstrap(t.Context(), a.db, c); err != nil {
			t.Fatal(err)
		}
	}
	t.Setenv("NOSHOW_SSO_ENABLED", "not-a-boolean")
	if _, err = loadConfig(); err == nil {
		t.Fatal("invalid SSO flag must not enable password login")
	}
}

func TestCORSAndPresence(t *testing.T) {
	a, _ := fixture(t)
	for _, origin := range []string{"https://nobeta.cn", "https://example.org"} {
		r := request("OPTIONS", "/api/admin/images", "", nil)
		r.Header.Set("Origin", origin)
		w := send(t, a, r, 204)
		if (w.Header().Get("Access-Control-Allow-Origin") == origin) != a.cfg.origins[origin] {
			t.Fatal(origin)
		}
	}
	now := time.Now()
	const id = "7ad072dc-4076-4576-8004-3f4efe2c6cb9"
	if a.visits.online(id, now) != 1 || a.visits.online(strings.ToUpper(id), now) != 1 || a.visits.online("bad", now.Add(45*time.Second)) != 0 {
		t.Fatal("visit expiry")
	}
	r := request("GET", "/api/public/presence", "", nil)
	r.Header.Set("X-Noshow-Visit", id)
	w := send(t, a, r, 200)
	if w.Header().Get("Cache-Control") != "no-store" || data[map[string]int](t, w)["online"] != 1 {
		t.Fatal(w.Body)
	}
}

func TestGuides(t *testing.T) {
	a, m := fixture(t)
	s := sessionFixture(a)
	columns := strings.Split(publicGuideColumns, ",")
	m.ExpectQuery("FROM guide_project WHERE status IN .*ORDER BY sort_order ASC,updated_at DESC,id DESC").WillReturnRows(sqlmock.NewRows(columns).AddRow("art", "画廊", nil, "简介", nil, "REDIRECT", "/gallery", 1))
	w := send(t, a, request("GET", "/api/public/guides", "", nil), 200)
	if !bytes.Contains(w.Body.Bytes(), []byte(`"mainUrl":"/gallery"`)) || bytes.Contains(w.Body.Bytes(), []byte("createdBy")) {
		t.Fatal(w.Body)
	}
	m.ExpectQuery("WHERE slug=. AND status IN").WithArgs("draft").WillReturnRows(sqlmock.NewRows(columns))
	send(t, a, request("GET", "/api/public/guides/draft", "", nil), 404)
	for _, raw := range []string{`{}`, `{"slug":"ok","title":"t","description":"d","status":"PUBLISH"}`, `{"slug":"ok","title":"t","description":"d","status":"REDIRECT","mainUrl":"//bad.example"}`} {
		expectAuth(m)
		send(t, a, request("POST", "/api/admin/guides", raw, s), 400)
	}
	const raw = `{"slug":"art","title":"画廊","status":"REDIRECT","mainUrl":"/gallery","description":"简介","markdownContent":"ignored","sortOrder":1}`
	expectAuth(m)
	m.ExpectBegin()
	m.ExpectExec("INSERT INTO guide_project").WithArgs("art", "画廊", nil, "简介", nil, "REDIRECT", "/gallery", 1, nil, nil, nil, nil, 7, 7).WillReturnResult(sqlmock.NewResult(77, 1))
	now := time.Now()
	m.ExpectQuery("FROM guide_project WHERE id=").WithArgs(77).WillReturnRows(sqlmock.NewRows(strings.Split(detailColumns+",id,created_by,updated_by,created_at,updated_at", ",")).AddRow("art", "画廊", nil, "简介", nil, "REDIRECT", "/gallery", 1, nil, nil, nil, nil, 77, 7, 7, now, now))
	m.ExpectCommit()
	result := data[guideDetail](t, send(t, a, request("POST", "/api/admin/guides", raw, s), 200))
	if result.ID != 77 || result.Slug != "art" || result.Markdown != nil {
		t.Fatal(result)
	}
	expectAuth(m)
	m.ExpectBegin()
	m.ExpectExec("UPDATE guide_project").WillReturnError(&mysql.MySQLError{Number: 1062})
	m.ExpectRollback()
	w = send(t, a, request("PUT", "/api/admin/guides/77", raw, s), 400)
	if !strings.Contains(w.Body.String(), "SLUG_ALREADY_EXISTS") {
		t.Fatal(w.Body)
	}
}

func TestReadBodyError(t *testing.T) {
	a, _ := fixture(t)
	r := request("POST", "/api/admin/auth/login", "", sessionFixture(a))
	r.Body = io.NopCloser(io.MultiReader(strings.NewReader("{}"), errorReader{}))
	send(t, a, r, 400)
}

type errorReader struct{}

func (errorReader) Read([]byte) (int, error) { return 0, errors.New("invalid body") }
