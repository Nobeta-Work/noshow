package main

import (
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"
	_ "time/tzdata"

	"github.com/go-sql-driver/mysql"
)

const version = "0.7.2"

type config struct {
	port, storage                                string
	mysql                                        *mysql.Config
	origins                                      map[string]bool
	secure                                       bool
	sameSite                                     http.SameSite
	initAdmin                                    bool
	username, password, displayName              string
	sso                                          bool
	issuer, clientID, secret, callback, frontend string
	imageMax, fileMax, requestMax                int64
	images, files                                map[string]bool
}

func env(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}

func csv(value string) map[string]bool {
	items := map[string]bool{}
	for _, part := range strings.Split(value, ",") {
		if s := strings.TrimSpace(part); s != "" {
			items[s] = true
		}
	}
	return items
}

func size(key, fallback string) (int64, error) {
	s := strings.ToUpper(env(key, fallback))
	for unit, scale := range map[string]int64{"GB": 1 << 30, "MB": 1 << 20, "KB": 1 << 10} {
		if n, found := strings.CutSuffix(s, unit); found {
			v, err := strconv.ParseInt(strings.TrimSpace(n), 10, 64)
			if err == nil && v > 0 && v <= (1<<40)/scale {
				return v * scale, nil
			}
		}
	}
	return 0, fmt.Errorf("invalid size in %s", key)
}

// Keep accepting the single-host MySQL URLs used by the previous Compose file.
func databaseConfig() (*mysql.Config, error) {
	raw := env("NOSHOW_DATASOURCE_URL", "mysql://127.0.0.1:3306/noshow")
	u, err := url.Parse(strings.TrimPrefix(raw, "jdbc:"))
	if err != nil || u.Scheme != "mysql" || u.Hostname() == "" || u.User != nil || len(u.Path) < 2 || strings.Contains(u.Path[1:], "/") {
		return nil, errors.New("invalid NOSHOW_DATASOURCE_URL, expected mysql://host:port/database")
	}
	c := mysql.NewConfig()
	port := u.Port()
	if port == "" {
		port = "3306"
	}
	c.Net = "tcp"
	c.Addr = net.JoinHostPort(u.Hostname(), port)
	c.DBName = u.Path[1:]
	c.User = env("NOSHOW_DATASOURCE_USERNAME", "noshow")
	c.Passwd = os.Getenv("NOSHOW_DATASOURCE_PASSWORD")
	c.Timeout = 5 * time.Second
	c.ReadTimeout = 30 * time.Second
	c.WriteTimeout = 30 * time.Second
	if err := c.Apply(mysql.Charset("utf8mb4", "")); err != nil {
		return nil, err
	}
	c.ClientFoundRows = true
	c.ParseTime = true
	zone := u.Query().Get("serverTimezone")
	if zone == "" {
		zone = "Asia/Shanghai"
	}
	if c.Loc, err = time.LoadLocation(zone); err != nil {
		return nil, err
	}
	switch strings.ToLower(u.Query().Get("useSSL")) {
	case "true":
		c.TLSConfig = "true"
	case "false", "":
	default:
		return nil, errors.New("invalid useSSL setting")
	}
	return c, nil
}

func loadConfig() (config, error) {
	var c config
	var err error
	c.port = env("NOSHOW_SERVER_PORT", "8081")
	if n, e := strconv.Atoi(c.port); e != nil || n < 1 || n > 65535 {
		return c, errors.New("invalid NOSHOW_SERVER_PORT")
	}
	if c.mysql, err = databaseConfig(); err != nil {
		return c, err
	}
	c.storage = env("NOSHOW_STORAGE_ROOT_PATH", "./data")
	c.origins = csv(env("NOSHOW_CORS_ALLOWED_ORIGINS", "http://localhost:5173"))
	for key, dest := range map[string]*bool{"NOSHOW_SSO_ENABLED": &c.sso, "NOSHOW_INIT_ADMIN_ENABLED": &c.initAdmin, "NOSHOW_SESSION_COOKIE_SECURE": &c.secure} {
		if *dest, err = strconv.ParseBool(env(key, "false")); err != nil {
			return c, fmt.Errorf("invalid boolean in %s", key)
		}
	}
	switch strings.ToLower(env("NOSHOW_SESSION_COOKIE_SAME_SITE", "lax")) {
	case "lax":
		c.sameSite = http.SameSiteLaxMode
	case "strict":
		c.sameSite = http.SameSiteStrictMode
	case "none":
		if !c.secure {
			return c, errors.New("SameSite=None requires secure cookies")
		}
		c.sameSite = http.SameSiteNoneMode
	default:
		return c, errors.New("invalid NOSHOW_SESSION_COOKIE_SAME_SITE")
	}
	c.username = env("NOSHOW_INIT_ADMIN_USERNAME", "admin")
	c.password = os.Getenv("NOSHOW_INIT_ADMIN_PASSWORD")
	c.displayName = env("NOSHOW_INIT_ADMIN_DISPLAY_NAME", "Administrator")
	c.images = csv(strings.ToLower(env("NOSHOW_UPLOAD_IMAGE_ALLOWED_EXTENSIONS", "jpg,jpeg,png,gif,webp,bmp,svg")))
	c.files = csv(strings.ToLower(env("NOSHOW_UPLOAD_FILE_ALLOWED_EXTENSIONS", "exe,msi,zip,7z,rar,pdf,apk")))
	hard, err := size("NOSHOW_UPLOAD_HARD_MAX_FILE_SIZE", "500MB")
	if err != nil {
		return c, err
	}
	if c.requestMax, err = size("NOSHOW_UPLOAD_HARD_MAX_REQUEST_SIZE", "500MB"); err != nil {
		return c, err
	}
	for name, target := range map[string]*int64{"IMAGE": &c.imageMax, "FILE": &c.fileMax} {
		key := "NOSHOW_UPLOAD_" + name + "_MAX_FILE_SIZE_MB"
		d := "500"
		if name == "IMAGE" {
			d = "30"
		}
		n, e := strconv.ParseInt(env(key, d), 10, 32)
		if e != nil || n < 1 {
			return c, fmt.Errorf("invalid %s", key)
		}
		*target = min(hard, n<<20)
	}
	if c.sso {
		c.issuer = strings.TrimRight(env("PARA_AUTH_ISSUER", "https://nobeta.cn/auth"), "/")
		c.clientID = env("PARA_AUTH_CLIENT_ID", "")
		c.secret = os.Getenv("PARA_AUTH_CLIENT_SECRET")
		c.callback = env("PARA_AUTH_REDIRECT_URI", "http://localhost:5173/login/oauth2/code/para")
		c.frontend = strings.TrimRight(env("NOSHOW_FRONTEND_URL", "http://localhost:5173"), "/")
		if c.clientID == "" || strings.TrimSpace(c.secret) == "" {
			return c, errors.New("missing Para Auth client credentials")
		}
		for _, v := range []string{c.issuer, c.callback, c.frontend} {
			u, e := url.Parse(v)
			if e != nil || u.Hostname() == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" ||
				(u.Scheme != "https" && !(u.Scheme == "http" && (u.Hostname() == "localhost" || net.ParseIP(u.Hostname()).IsLoopback()))) {
				return c, errors.New("SSO URLs require HTTPS or local HTTP")
			}
		}
	}
	return c, nil
}
