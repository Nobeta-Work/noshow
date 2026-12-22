package main

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"errors"
	"io"
	"io/fs"
	"log"
	"mime"
	"mime/multipart"
	"net/http"
	"os"
	"path"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"
)

var imageTypes = map[string]string{"png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "gif": "image/gif", "webp": "image/webp", "bmp": "image/bmp", "svg": "image/svg+xml"}

type storedFile struct {
	ID          int64     `json:"id"`
	Original    string    `json:"originalFilename"`
	Extension   string    `json:"extension"`
	ContentType string    `json:"contentType"`
	Size        int64     `json:"fileSize"`
	URL         string    `json:"downloadUrl"`
	UploadedBy  int64     `json:"uploadedBy"`
	UploadedAt  time.Time `json:"uploadedAt"`
}

func (a *app) files(w http.ResponseWriter, r *http.Request, _ admin) error {
	limit, cursor, err := pagination(r.URL.Query(), 32)
	if err != nil {
		return err
	}
	q := "SELECT id,original_filename,extension,content_type,file_size,storage_key,uploaded_by,uploaded_at FROM stored_file"
	var args []any
	if cursor > 0 {
		q += " WHERE id < ?"
		args = append(args, cursor)
	}
	rows, err := a.db.QueryContext(r.Context(), q+" ORDER BY id DESC LIMIT ?", append(args, limit+1)...)
	if err != nil {
		return err
	}
	defer rows.Close()
	list := []storedFile{}
	for rows.Next() {
		var i storedFile
		var key string
		if err = rows.Scan(&i.ID, &i.Original, &i.Extension, &i.ContentType, &i.Size, &key, &i.UploadedBy, &i.UploadedAt); err != nil {
			return err
		}
		i.URL = "/f/" + strings.TrimPrefix(key, "files/")
		list = append(list, i)
	}
	if err = rows.Err(); err != nil {
		return err
	}
	return ok(w, paginate(list, limit, func(i storedFile) int64 { return i.ID }))
}

func ext(name string) string { return strings.ToLower(strings.TrimPrefix(path.Ext(name), ".")) }
func validateImage(file multipart.File, extension string) error {
	if extension == "svg" {
		if err := validateSVG(file); err != nil {
			return err
		}
	} else {
		var prefix [512]byte
		n, err := io.ReadFull(file, prefix[:])
		if err != nil && err != io.ErrUnexpectedEOF {
			return err
		}
		if http.DetectContentType(prefix[:n]) != imageTypes[extension] {
			return bad("INVALID_IMAGE", "图片内容与扩展名不符")
		}
	}
	_, err := file.Seek(0, io.SeekStart)
	return err
}

// Large uploads spool to a temporary file. Validate before publishing any key.
func (a *app) store(src io.Reader, extension string) (string, error) {
	date := time.Now().In(a.cfg.mysql.Loc).Format("2006/01/02")
	if err := a.root.MkdirAll(date, 0750); err != nil {
		return "", err
	}
	for range 10 {
		var b [3]byte
		rand.Read(b[:])
		key := date + "/" + hex.EncodeToString(b[:]) + "." + extension
		f, err := a.root.OpenFile(key, os.O_WRONLY|os.O_EXCL|os.O_CREATE, 0640)
		if errors.Is(err, fs.ErrExist) {
			continue
		}
		if err != nil {
			return "", err
		}
		_, copyErr := io.Copy(f, src)
		err = f.Close()
		if copyErr != nil || err != nil {
			a.remove(key)
			return "", errors.Join(copyErr, err)
		}
		return key, nil
	}
	return "", fail(500, "STORAGE_KEY_EXHAUSTED", "无法生成唯一的文件存储键")
}

func (a *app) remove(key string) {
	if err := a.root.Remove(key); err != nil && !errors.Is(err, fs.ErrNotExist) {
		log.Printf("storage cleanup: %v", err)
	}
}

func dimension(s string) (int, error) {
	if s == "" {
		return 0, nil
	}
	n, err := strconv.ParseInt(s, 10, 32)
	if err != nil || n < 0 {
		return 0, bad("INVALID_DIMENSIONS", "图片尺寸无效")
	}
	return int(n), nil
}

func (a *app) upload(w http.ResponseWriter, r *http.Request, user admin, image bool) error {
	r.Body = http.MaxBytesReader(w, r.Body, a.cfg.requestMax)
	if err := r.ParseMultipartForm(1 << 20); err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) || errors.Is(err, multipart.ErrMessageTooLarge) {
			return fail(413, "UPLOAD_TOO_LARGE", "请求过大")
		}
		return bad("INVALID_MULTIPART", "无效的上传请求")
	}
	defer r.MultipartForm.RemoveAll()
	file, header, err := r.FormFile("file")
	if err != nil {
		return bad("FILE_REQUIRED", "文件不能为空")
	}
	defer file.Close()
	if header.Size == 0 {
		return bad("FILE_REQUIRED", "文件不能为空")
	}
	name := path.Base(strings.ReplaceAll(header.Filename, "\\", "/"))
	if utf8.RuneCountInString(name) > 255 || strings.ContainsAny(name, "\r\n\x00") {
		return bad("INVALID_FILENAME", "文件名无效")
	}
	extension := ext(name)
	var width, height int
	var shown bool
	kind := header.Header.Get("Content-Type")
	prefix := "/f/"
	if image {
		prefix = "/i/"
		if header.Size > a.cfg.imageMax {
			return bad("IMAGE_TOO_LARGE", "图片过大")
		}
		kind = imageTypes[extension]
		if kind == "" || !a.cfg.images[extension] {
			return bad("IMAGE_EXTENSION_NOT_ALLOWED", "图片类型不被允许")
		}
		if width, err = dimension(r.FormValue("width")); err != nil {
			return err
		}
		if height, err = dimension(r.FormValue("height")); err != nil {
			return err
		}
		if raw := r.FormValue("shown"); raw != "" {
			if shown, err = strconv.ParseBool(raw); err != nil {
				return bad("INVALID_SHOWN", "无效的展出状态")
			}
		}
		if err = validateImage(file, extension); err != nil {
			return err
		}
	} else {
		if header.Size > a.cfg.fileMax {
			return bad("FILE_TOO_LARGE", "文件过大")
		}
		if !a.cfg.files[extension] || extension == "" || len(extension) > 20 {
			return bad("FILE_EXTENSION_NOT_ALLOWED", "文件类型不被允许")
		}
		if kind == "" || len(kind) > 120 {
			kind = "application/octet-stream"
		}
	}
	key, err := a.store(file, extension)
	if err != nil {
		return err
	}
	var result sql.Result
	if image {
		result, err = a.db.ExecContext(r.Context(), `INSERT INTO gallery_image
    (original_filename,display_name,shown,content_type,file_size,width,height,storage_key,uploaded_by)
    VALUES(?,?,?,?,?,?,?,?,?)`, name, name, shown, kind, header.Size, width, height, key, user.ID)
	} else {
		result, err = a.db.ExecContext(r.Context(), `INSERT INTO stored_file
    (original_filename,extension,content_type,file_size,storage_key,uploaded_by) VALUES(?,?,?,?,?,?)`, name, extension, kind, header.Size, key, user.ID)
	}
	if err != nil {
		a.remove(key)
		return err
	}
	id, err := result.LastInsertId()
	if err != nil {
		return err
	}
	return ok(w, map[string]any{"id": id, "downloadUrl": prefix + key})
}

func (a *app) uploadFile(w http.ResponseWriter, r *http.Request, user admin) error {
	return a.upload(w, r, user, false)
}

func (a *app) uploadImage(w http.ResponseWriter, r *http.Request, user admin) error {
	return a.upload(w, r, user, true)
}

func (a *app) deleteMedia(w http.ResponseWriter, r *http.Request, image bool) error {
	id, err := idParam(r)
	if err != nil {
		return err
	}
	table := "stored_file"
	if image {
		table = "gallery_image"
	}
	ctx := r.Context()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	var key string
	err = tx.QueryRowContext(ctx, "SELECT storage_key FROM "+table+" WHERE id=? FOR UPDATE", id).Scan(&key)
	if errors.Is(err, sql.ErrNoRows) {
		if image {
			return imageMissing()
		}
		return fail(404, "FILE_NOT_FOUND", "文件不存在")
	}
	if err != nil {
		return err
	}
	if !safeKey(key) {
		return bad("INVALID_STORAGE_KEY", "无效的存储路径")
	}
	if _, err = tx.ExecContext(ctx, "DELETE FROM "+table+" WHERE id=?", id); err != nil {
		return err
	}
	// Keep a rollback copy outside the served path until the database commits.
	tmp := ".removing-" + randomID()
	err = a.root.Rename(key, tmp)
	moved := err == nil
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	if err = tx.Commit(); err != nil {
		if moved {
			return errors.Join(err, a.root.Rename(tmp, key))
		}
		return err
	}
	if moved {
		a.remove(tmp)
	}
	return ok(w, nil)
}

func (a *app) deleteFile(w http.ResponseWriter, r *http.Request, _ admin) error {
	return a.deleteMedia(w, r, false)
}

func (a *app) deleteImage(w http.ResponseWriter, r *http.Request, _ admin) error {
	return a.deleteMedia(w, r, true)
}

func safeKey(key string) bool {
	return fs.ValidPath(key) && !strings.HasPrefix(key, ".") && !strings.Contains(key, "/.") && !strings.ContainsAny(key, "\\\x00")
}

func (a *app) serveMedia(w http.ResponseWriter, r *http.Request, image bool) {
	key := r.PathValue("key")
	if !safeKey(key) {
		http.NotFound(w, r)
		return
	}
	legacy := "files/"
	if image {
		legacy = "gallery/"
	}
	f, err := a.root.Open(key)
	if errors.Is(err, fs.ErrNotExist) {
		f, err = a.root.Open(legacy + key)
	}
	if err != nil {
		http.NotFound(w, r)
		return
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil || !info.Mode().IsRegular() {
		http.NotFound(w, r)
		return
	}
	h := w.Header()
	h.Set("Content-Security-Policy", mediaPolicy)
	if kind := imageTypes[ext(key)]; image && kind != "" {
		h.Set("Content-Type", kind)
	} else {
		h.Set("Content-Type", "application/octet-stream")
		h.Set("Content-Disposition", mime.FormatMediaType("attachment", map[string]string{"filename": path.Base(key)}))
	}
	http.ServeContent(w, r, key, info.ModTime(), f)
}

func (a *app) serveImage(w http.ResponseWriter, r *http.Request) { a.serveMedia(w, r, true) }
func (a *app) serveFile(w http.ResponseWriter, r *http.Request)  { a.serveMedia(w, r, false) }
