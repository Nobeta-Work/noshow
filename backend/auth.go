package main

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"database/sql"
	"encoding/base64"
	"errors"
	"net/http"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"golang.org/x/crypto/bcrypt"
)

type admin struct {
	ID          int64  `json:"id"`
	Username    string `json:"username"`
	DisplayName string `json:"displayName"`
}

func bootstrap(ctx context.Context, db *sql.DB, c config) error {
	if !c.initAdmin {
		return nil
	}
	var exists bool
	if err := db.QueryRowContext(ctx, "SELECT EXISTS (SELECT 1 FROM admin_user)").Scan(&exists); err != nil || exists {
		return err
	}
	if strings.TrimSpace(c.password) == "" || c.password == "replace_with_initial_admin_password" || c.password == "change_me" {
		return errors.New("set a real NOSHOW_INIT_ADMIN_PASSWORD to initialize the first administrator")
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(c.password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	_, err = db.ExecContext(ctx, "INSERT INTO admin_user(username,password_hash,display_name,enabled) VALUES (?,?,?,1)", c.username, hash, c.displayName)
	return err
}

const cookieName = "NOSHOW_SESSION"

type session struct {
	id, csrf string
	adminID  int64
	subject  string
	expires  time.Time
	pending  *authorization
}

type sessions struct {
	mu      sync.Mutex
	entries map[string]*session
	sweep   time.Time
}

func randomID() string {
	var buf [32]byte
	rand.Read(buf[:])
	return base64.RawURLEncoding.EncodeToString(buf[:])
}

func sessionID(r *http.Request) string {
	if c, e := r.Cookie(cookieName); e == nil {
		return c.Value
	}
	return ""
}

func (a *app) setCookie(w http.ResponseWriter, id string) {
	c := &http.Cookie{Name: cookieName, Value: id, Path: "/", HttpOnly: true, Secure: a.cfg.secure, SameSite: a.cfg.sameSite}
	if id == "" {
		c.MaxAge = -1
	}
	http.SetCookie(w, c)
}

// Return a snapshot so no mutable session state escapes the lock. A successful
// login replaces both the session ID and the CSRF token.
func (a *app) session(w http.ResponseWriter, r *http.Request, create bool) (session, error) {
	store := &a.sessions
	store.mu.Lock()
	defer store.mu.Unlock()
	now := time.Now()
	if !now.Before(store.sweep) {
		for k, v := range store.entries {
			if !now.Before(v.expires) {
				delete(store.entries, k)
			}
		}
		store.sweep = now.Add(time.Minute)
	}
	id := sessionID(r)
	s := store.entries[id]
	if s == nil || !now.Before(s.expires) {
		delete(store.entries, id)
		if !create {
			return session{}, unauthorized()
		}
		if len(store.entries) >= 10000 {
			return session{}, fail(429, "SESSION_LIMIT", "请求过多，请稍后再试")
		}
		s = &session{id: randomID(), csrf: randomID()}
		store.entries[s.id] = s
		a.setCookie(w, s.id)
	}
	s.expires = now.Add(30 * time.Minute)
	return *s, nil
}

func (a *app) signIn(w http.ResponseWriter, s session, id int64, sub string) error {
	store := &a.sessions
	store.mu.Lock()
	defer store.mu.Unlock()
	old := store.entries[s.id]
	if old == nil || !time.Now().Before(old.expires) {
		return unauthorized()
	}
	delete(store.entries, s.id)
	next := &session{id: randomID(), csrf: randomID(), adminID: id, subject: sub, expires: time.Now().Add(30 * time.Minute)}
	store.entries[next.id] = next
	a.setCookie(w, next.id)
	return nil
}

func (a *app) discard(w http.ResponseWriter, id string) {
	a.sessions.mu.Lock()
	delete(a.sessions.entries, id)
	a.sessions.mu.Unlock()
	a.setCookie(w, "")
}

func (a *app) csrf(w http.ResponseWriter, r *http.Request) error {
	s, err := a.session(w, r, true)
	if err != nil {
		return err
	}
	return ok(w, map[string]string{"headerName": "X-CSRF-TOKEN", "token": s.csrf})
}

func validCSRF(r *http.Request, s session) bool {
	return s.csrf != "" && subtle.ConstantTimeCompare([]byte(s.csrf), []byte(r.Header.Get("X-CSRF-TOKEN"))) == 1
}

func (a *app) login(w http.ResponseWriter, r *http.Request) error {
	s, err := a.session(w, r, false)
	if err != nil || !validCSRF(r, s) {
		return forbidden()
	}
	if a.cfg.sso {
		return fail(403, "SSO_REQUIRED", "请使用 Para Auth 登录")
	}
	var input struct{ Username, Password string }
	if err = readJSON(w, r, &input); err != nil {
		return err
	}
	fields := map[string]string{}
	if strings.TrimSpace(input.Username) == "" || utf8.RuneCountInString(input.Username) > 64 {
		fields["username"] = "用户名须为 1 至 64 个字符"
	}
	if strings.TrimSpace(input.Password) == "" || utf8.RuneCountInString(input.Password) > 128 {
		fields["password"] = "密码须为 1 至 128 个字符"
	}
	if len(fields) > 0 {
		return &failure{400, "VALIDATION_ERROR", "参数校验失败", fields}
	}
	var user admin
	var hash string
	var enabled bool
	err = a.db.QueryRowContext(r.Context(), "SELECT id,username,display_name,password_hash,enabled FROM admin_user WHERE username=?", input.Username).Scan(&user.ID, &user.Username, &user.DisplayName, &hash, &enabled)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return err
	}
	if err != nil || !enabled || bcrypt.CompareHashAndPassword([]byte(hash), []byte(input.Password)) != nil {
		return fail(401, "INVALID_CREDENTIALS", "账号或密码错误")
	}
	if err = a.signIn(w, s, user.ID, ""); err != nil {
		return err
	}
	return ok(w, user)
}

func (a *app) lookupAdmin(ctx context.Context, id int64, sub string) (admin, error) {
	var u admin
	var row *sql.Row
	if sub != "" {
		row = a.db.QueryRowContext(ctx, `SELECT a.id,a.username,a.display_name FROM admin_user a
    JOIN admin_sso_identity s ON a.id=s.admin_id WHERE s.issuer=? AND s.subject=? AND a.enabled=1`, a.cfg.issuer, sub)
	} else {
		row = a.db.QueryRowContext(ctx, "SELECT id,username,display_name FROM admin_user WHERE id=? AND enabled=1", id)
	}
	err := row.Scan(&u.ID, &u.Username, &u.DisplayName)
	return u, err
}

func (a *app) protected(next func(http.ResponseWriter, *http.Request, admin) error) endpoint {
	return func(w http.ResponseWriter, r *http.Request) error {
		s, err := a.session(w, r, false)
		if err != nil || s.adminID == 0 {
			return unauthorized()
		}
		if r.Method != "GET" && r.Method != "HEAD" && !validCSRF(r, s) {
			return forbidden()
		}
		if a.cfg.sso != (s.subject != "") {
			a.discard(w, s.id)
			return unauthorized()
		}
		user, err := a.lookupAdmin(r.Context(), s.adminID, s.subject)
		if err != nil && !errors.Is(err, sql.ErrNoRows) {
			return err
		}
		if err != nil || user.ID != s.adminID {
			a.discard(w, s.id)
			return unauthorized()
		}
		return next(w, r, user)
	}
}

func (a *app) logout(w http.ResponseWriter, r *http.Request, _ admin) error {
	a.discard(w, sessionID(r))
	return ok(w, nil)
}
