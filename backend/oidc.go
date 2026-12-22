package main

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/coreos/go-oidc/v3/oidc"
	"golang.org/x/oauth2"
)

type authorization struct {
	state, nonce, verifier string
	expires                time.Time
}

type paraClient struct {
	oauth    oauth2.Config
	verifier *oidc.IDTokenVerifier
	http     *http.Client
}

func newPara(cfg config, client *http.Client) *paraClient {
	ctx := oidc.ClientContext(context.Background(), client)
	keys := oidc.NewRemoteKeySet(ctx, cfg.issuer+"/oauth2/jwks")
	return &paraClient{
		http: client,
		oauth: oauth2.Config{ClientID: cfg.clientID, ClientSecret: cfg.secret, RedirectURL: cfg.callback, Scopes: []string{oidc.ScopeOpenID},
			Endpoint: oauth2.Endpoint{AuthURL: cfg.issuer + "/oauth2/authorize", TokenURL: cfg.issuer + "/oauth2/token", AuthStyle: oauth2.AuthStyleInHeader}},
		verifier: oidc.NewVerifier(cfg.issuer, keys, &oidc.Config{ClientID: cfg.clientID, SupportedSigningAlgs: []string{oidc.RS256}}),
	}
}

func (a *app) authorize(w http.ResponseWriter, r *http.Request) error {
	s, err := a.session(w, r, true)
	if err != nil {
		return err
	}
	p := &authorization{randomID(), randomID(), oauth2.GenerateVerifier(), time.Now().Add(5 * time.Minute)}
	a.sessions.mu.Lock()
	if entry := a.sessions.entries[s.id]; entry != nil {
		entry.pending = p
	}
	a.sessions.mu.Unlock()
	target := a.para.oauth.AuthCodeURL(p.state, oidc.Nonce(p.nonce), oauth2.S256ChallengeOption(p.verifier))
	http.Redirect(w, r, target, 302)
	return nil
}

// Consume the browser-bound state before making any outbound request.
func (s *sessions) consume(id, state string) *authorization {
	s.mu.Lock()
	defer s.mu.Unlock()
	entry := s.entries[id]
	if entry == nil || entry.pending == nil || entry.pending.state != state {
		return nil
	}
	p := entry.pending
	entry.pending = nil
	if time.Now().After(p.expires) || time.Now().After(entry.expires) {
		return nil
	}
	return p
}

func (p *paraClient) exchange(ctx context.Context, code string, auth *authorization) (string, error) {
	ctx = oidc.ClientContext(ctx, p.http)
	tok, err := p.oauth.Exchange(ctx, code, oauth2.VerifierOption(auth.verifier))
	if err != nil {
		return "", err
	}
	raw, _ := tok.Extra("id_token").(string)
	id, err := p.verifier.Verify(ctx, raw)
	if err != nil {
		return "", err
	}
	var claims struct {
		AZP string `json:"azp"`
	}
	if id.Claims(&claims) != nil || id.Nonce != auth.nonce || strings.TrimSpace(id.Subject) == "" ||
		id.IssuedAt.IsZero() || id.IssuedAt.After(time.Now().Add(time.Minute)) ||
		((len(id.Audience) > 1 || claims.AZP != "") && claims.AZP != p.oauth.ClientID) {
		return "", errors.New("invalid ID token claims")
	}
	return id.Subject, nil
}

func (a *app) callback(w http.ResponseWriter, r *http.Request) error {
	finish := func(q string) error {
		http.Redirect(w, r, a.cfg.frontend+"/admin/login?"+q, 302)
		return nil
	}
	q := r.URL.Query()
	id := sessionID(r)
	p := a.sessions.consume(id, q.Get("state"))
	if p == nil {
		return finish("error=sso_failed")
	}
	if q.Get("error") == "access_denied" {
		return finish("error=access_denied")
	}
	if q.Get("error") != "" || q.Get("code") == "" {
		return finish("error=sso_failed")
	}
	sub, err := a.para.exchange(r.Context(), q.Get("code"), p)
	if err != nil {
		return finish("error=sso_failed")
	}
	user, err := a.lookupAdmin(r.Context(), 0, sub)
	if errors.Is(err, sql.ErrNoRows) {
		return finish("error=access_denied")
	}
	if err != nil || a.signIn(w, session{id: id}, user.ID, sub) != nil {
		return finish("error=sso_failed")
	}
	return finish("sso=complete")
}
