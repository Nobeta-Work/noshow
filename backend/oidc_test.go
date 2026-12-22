package main

import (
	"bytes"
	"crypto/rand"
	"crypto/rsa"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"testing"
	"time"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/go-jose/go-jose/v4"
	"golang.org/x/oauth2"
)

type transport func(*http.Request) (*http.Response, error)

func (f transport) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }
func jsonResponse(req *http.Request, obj any) (*http.Response, error) {
	data, err := json.Marshal(obj)
	return &http.Response{StatusCode: 200, Header: http.Header{"Content-Type": []string{"application/json"}}, Body: io.NopCloser(bytes.NewReader(data)), Request: req}, err
}

// Exercise the actual OAuth exchange and OIDC verifier without a network listener.
func TestParaAuth(t *testing.T) {
	key, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatal(err)
	}
	signer, err := jose.NewSigner(jose.SigningKey{Algorithm: jose.RS256, Key: key}, nil)
	if err != nil {
		t.Fatal(err)
	}
	for _, scenario := range []string{"ok", "unbound", "bad-state", "nonce", "aud", "iss", "exp", "bad-signature"} {
		t.Run(scenario, func(t *testing.T) {
			a, m := fixture(t)
			cfg := &a.cfg
			cfg.sso = true
			cfg.issuer = "https://accounts.example.org/auth"
			cfg.callback = "https://site.example.org/login/oauth2/code/para"
			cfg.frontend = "https://site.example.org"
			cfg.clientID = "client"
			cfg.secret = "test-secret"
			cfg.secure = true
			var auth url.Values
			exchanges := 0
			client := &http.Client{Transport: transport(func(req *http.Request) (*http.Response, error) {
				switch req.URL.String() {
				case cfg.issuer + "/oauth2/jwks":
					return jsonResponse(req, jose.JSONWebKeySet{Keys: []jose.JSONWebKey{{Key: &key.PublicKey, Algorithm: "RS256", Use: "sig"}}})
				case cfg.issuer + "/oauth2/token":
					exchanges++
					id, secret, valid := req.BasicAuth()
					if !valid || id != cfg.clientID || secret != cfg.secret || req.Method != "POST" || req.FormValue("code") != "sample" || req.FormValue("redirect_uri") != cfg.callback ||
						oauth2.S256ChallengeFromVerifier(req.FormValue("code_verifier")) != auth.Get("code_challenge") {
						return nil, fmt.Errorf("unexpected token request")
					}
					now := time.Now()
					claims := map[string]any{"iss": cfg.issuer, "sub": "account42", "aud": cfg.clientID, "iat": now.Unix(), "exp": now.Add(time.Minute).Unix(), "nonce": auth.Get("nonce")}
					switch scenario {
					case "nonce", "aud", "iss":
						claims[scenario] = "other"
					case "exp":
						claims["exp"] = now.Add(-time.Hour).Unix()
					}
					payload, _ := json.Marshal(claims)
					signed, e := signer.Sign(payload)
					if e != nil {
						return nil, e
					}
					token, e := signed.CompactSerialize()
					if e != nil {
						return nil, e
					}
					if scenario == "bad-signature" {
						token = token[:strings.LastIndexByte(token, '.')+1] + "AA"
					}
					return jsonResponse(req, map[string]any{"access_token": "fixture", "token_type": "Bearer", "id_token": token})
				}
				return nil, fmt.Errorf("unexpected URL")
			})}
			a.para = newPara(*cfg, client)
			w := send(t, a, request("GET", "/oauth2/authorization/para", "", nil), 302)
			target, err := url.Parse(w.Header().Get("Location"))
			if err != nil {
				t.Fatal(err)
			}
			auth = target.Query()
			if !strings.HasPrefix(target.String(), cfg.issuer+"/oauth2/authorize?") || auth.Get("state") == "" || auth.Get("nonce") == "" || auth.Get("code_challenge_method") != "S256" || auth.Get("scope") != "openid" || auth.Get("redirect_uri") != cfg.callback {
				t.Fatal(target)
			}
			cookie := w.Result().Cookies()[0]
			if !cookie.Secure || !cookie.HttpOnly {
				t.Fatal(cookie)
			}
			s := a.sessions.entries[cookie.Value]
			send(t, a, request("POST", "/api/admin/auth/login", "{}", s), 403)
			state := auth.Get("state")
			if scenario == "bad-state" {
				state = "mismatch"
			}
			path := "/login/oauth2/code/para?code=sample&state=" + state
			expected := "error=sso_failed"
			if scenario == "ok" || scenario == "unbound" {
				rows := adminRow()
				if scenario == "ok" {
					expected = "sso=complete"
				} else {
					expected = "error=access_denied"
					rows = sqlmock.NewRows([]string{"id", "username", "display_name"})
				}
				m.ExpectQuery("JOIN admin_sso_identity .*a.enabled=1").WithArgs(cfg.issuer, "account42").WillReturnRows(rows)
			}
			w = send(t, a, request("GET", path, "", s), 302)
			if got := w.Header().Get("Location"); got != cfg.frontend+"/admin/login?"+expected {
				t.Fatal(got, expected)
			}
			if scenario == "ok" {
				nextID := w.Result().Cookies()[0].Value
				if nextID == s.id {
					t.Fatal("SSO must rotate the browser session")
				}
				authenticated := a.sessions.entries[nextID]
				m.ExpectQuery("JOIN admin_sso_identity").WithArgs(cfg.issuer, "account42").WillReturnRows(adminRow())
				send(t, a, request("GET", "/api/admin/auth/me", "", authenticated), 200)
				m.ExpectQuery("JOIN admin_sso_identity").WithArgs(cfg.issuer, "account42").WillReturnRows(sqlmock.NewRows([]string{"id", "username", "display_name"}))
				send(t, a, request("GET", "/api/admin/auth/me", "", authenticated), 401)
			} else if len(w.Result().Cookies()) != 0 {
				t.Fatal("failed callback issued a session")
			}
			replay := send(t, a, request("GET", path, "", s), 302)
			if !strings.HasSuffix(replay.Header().Get("Location"), "error=sso_failed") {
				t.Fatal("callback replay accepted")
			}
			if (scenario == "bad-state" && exchanges != 0) || (scenario != "bad-state" && exchanges != 1) {
				t.Fatal("unexpected token calls", exchanges)
			}
		})
	}
}
