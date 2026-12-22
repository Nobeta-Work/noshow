package main

import (
	"database/sql"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"
)

type app struct {
	cfg      config
	db       *sql.DB
	root     *os.Root
	sessions sessions
	visits   presence
	para     *paraClient
}

func newApp(cfg config, db *sql.DB, root *os.Root) *app {
	a := &app{cfg: cfg, db: db, root: root}
	a.sessions.entries = make(map[string]*session)
	if cfg.sso {
		a.para = newPara(cfg, &http.Client{Timeout: 12 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }})
	}
	return a
}

type failure struct {
	status        int
	code, message string
	fields        map[string]string
}

func (e *failure) Error() string { return e.code }
func fail(status int, code, message string) error {
	return &failure{status: status, code: code, message: message}
}

func bad(code, message string) error { return fail(400, code, message) }
func unauthorized() error            { return fail(401, "UNAUTHORIZED", "请先登录") }
func forbidden() error               { return fail(403, "FORBIDDEN", "无权访问该资源") }

type envelope struct {
	Success bool              `json:"success"`
	Code    string            `json:"code"`
	Message string            `json:"message"`
	Data    any               `json:"data"`
	Fields  map[string]string `json:"fieldErrors,omitempty"`
}

func respond(w http.ResponseWriter, status int, body envelope) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(body); err != nil {
		log.Printf("response: %v", err)
	}
}

func ok(w http.ResponseWriter, data any) error {
	respond(w, 200, envelope{Success: true, Code: "SUCCESS", Message: "OK", Data: data})
	return nil
}

func writeError(w http.ResponseWriter, err error) {
	var f *failure
	var tooLarge *http.MaxBytesError
	switch {
	case errors.As(err, &f):
	case errors.As(err, &tooLarge):
		f = &failure{status: 413, code: "UPLOAD_TOO_LARGE", message: "请求过大"}
	default:
		log.Printf("request failed: %v", err)
		f = &failure{status: 500, code: "INTERNAL_SERVER_ERROR", message: "服务器内部错误"}
	}
	respond(w, f.status, envelope{Code: f.code, Message: f.message, Fields: f.fields})
}

type endpoint func(http.ResponseWriter, *http.Request) error

func (h endpoint) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if err := h(w, r); err != nil {
		writeError(w, err)
	}
}

func readJSON(w http.ResponseWriter, r *http.Request, dst any) error {
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20))
	if err := dec.Decode(dst); err != nil || dec.Decode(new(any)) != io.EOF {
		return bad("INVALID_REQUEST", "请求内容无效")
	}
	return nil
}

func idParam(r *http.Request) (int64, error) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil || id <= 0 {
		return 0, bad("INVALID_ID", "无效的 ID")
	}
	return id, nil
}

func (a *app) routes() http.Handler {
	mux := http.NewServeMux()
	mux.Handle("GET /api/public/presence", endpoint(a.visits.get))
	mux.Handle("GET /api/public/guides", endpoint(a.publicGuides))
	mux.Handle("GET /api/public/guides/{slug}", endpoint(a.publicGuide))
	mux.Handle("GET /api/public/gallery-images", endpoint(a.publicGallery))
	mux.Handle("GET /api/public/gallery-images/{id}", endpoint(a.publicImage))
	mux.Handle("GET /api/public/gallery-images/tags", endpoint(a.publicTags))

	mux.Handle("GET /api/admin/auth/config", endpoint(func(w http.ResponseWriter, r *http.Request) error {
		return ok(w, map[string]any{"ssoEnabled": a.cfg.sso, "loginUrl": "/oauth2/authorization/para"})
	}))
	mux.Handle("GET /api/admin/auth/csrf", endpoint(a.csrf))
	mux.Handle("POST /api/admin/auth/login", endpoint(a.login))
	mux.Handle("GET /api/admin/auth/me", a.protected(func(w http.ResponseWriter, r *http.Request, user admin) error { return ok(w, user) }))
	mux.Handle("POST /api/admin/auth/logout", a.protected(a.logout))
	if a.para != nil {
		mux.Handle("GET /oauth2/authorization/para", endpoint(a.authorize))
		mux.Handle("GET /login/oauth2/code/para", endpoint(a.callback))
	}
	mux.Handle("GET /api/admin/guides", a.protected(a.adminGuides))
	mux.Handle("GET /api/admin/guides/{id}", a.protected(a.adminGuide))
	mux.Handle("POST /api/admin/guides", a.protected(a.saveGuide))
	mux.Handle("PUT /api/admin/guides/{id}", a.protected(a.saveGuide))
	mux.Handle("GET /api/admin/images", a.protected(a.adminGallery))
	mux.Handle("GET /api/admin/images/tags", a.protected(a.adminTags))
	mux.Handle("POST /api/admin/images", a.protected(a.uploadImage))
	mux.Handle("PATCH /api/admin/images/{id}", a.protected(a.metadata))
	mux.Handle("DELETE /api/admin/images/{id}", a.protected(a.deleteImage))
	mux.Handle("GET /api/admin/files", a.protected(a.files))
	mux.Handle("POST /api/admin/files", a.protected(a.uploadFile))
	mux.Handle("DELETE /api/admin/files/{id}", a.protected(a.deleteFile))
	mux.HandleFunc("GET /i/{key...}", a.serveImage)
	mux.HandleFunc("GET /f/{key...}", a.serveFile)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("X-Frame-Options", "DENY")
		h.Set("Referrer-Policy", "no-referrer")
		h.Add("Vary", "Origin")
		if origin := r.Header.Get("Origin"); origin != "" && a.cfg.origins[origin] {
			h.Set("Access-Control-Allow-Origin", origin)
			h.Set("Access-Control-Allow-Credentials", "true")
			h.Set("Access-Control-Allow-Methods", "GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS")
			h.Set("Access-Control-Allow-Headers", "Content-Type, X-CSRF-TOKEN, X-Noshow-Visit")
			h.Set("Access-Control-Max-Age", "3600")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(204)
			return
		}
		if !strings.HasPrefix(r.URL.Path, "/i/") && !strings.HasPrefix(r.URL.Path, "/f/") {
			h.Set("Cache-Control", "no-store")
		}
		mux.ServeHTTP(w, r)
	})
}
