package main

import (
	"context"
	"database/sql"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/go-sql-driver/mysql"
)

func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}

func run() error {
	cfg, err := loadConfig()
	if err != nil {
		return err
	}
	connector, err := mysql.NewConnector(cfg.mysql)
	if err != nil {
		return err
	}
	db := sql.OpenDB(connector)
	defer db.Close()
	db.SetMaxOpenConns(12)
	db.SetMaxIdleConns(3)
	db.SetConnMaxLifetime(3 * time.Minute)
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err = db.PingContext(ctx); err != nil {
		return err
	}
	if err = bootstrap(ctx, db, cfg); err != nil {
		return err
	}
	if err = os.MkdirAll(cfg.storage, 0750); err != nil {
		return err
	}
	root, err := os.OpenRoot(cfg.storage)
	if err != nil {
		return err
	}
	defer root.Close()
	app := newApp(cfg, db, root)
	server := &http.Server{Addr: ":" + cfg.port, Handler: app.routes(), ReadHeaderTimeout: 10 * time.Second, ReadTimeout: 15 * time.Minute, IdleTimeout: 90 * time.Second}
	done := make(chan error, 1)
	go func() {
		log.Printf("Noshow v%s listening on %s", version, server.Addr)
		done <- server.ListenAndServe()
	}()
	select {
	case err = <-done:
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}
		return err
	case <-ctx.Done():
		timeout, cancel := context.WithTimeout(context.Background(), 30*time.Second)
		defer cancel()
		return server.Shutdown(timeout)
	}
}
