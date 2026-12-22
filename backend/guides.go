package main

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/go-sql-driver/mysql"
)

type guideItem struct {
	Slug        string  `json:"slug"`
	Title       string  `json:"title"`
	Subtitle    *string `json:"subtitle"`
	Description string  `json:"description"`
	LogoURL     *string `json:"logoUrl"`
	Status      string  `json:"status"`
	MainURL     *string `json:"mainUrl"`
	SortOrder   int     `json:"sortOrder"`
}

type guide struct {
	guideItem
	MainLabel *string `json:"mainLabel"`
	SubURL    *string `json:"subUrl"`
	SubLabel  *string `json:"subLabel"`
	Markdown  *string `json:"markdownContent"`
}

type guideDetail struct {
	guide
	ID        int64     `json:"id"`
	CreatedBy int64     `json:"createdBy"`
	UpdatedBy int64     `json:"updatedBy"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type guideSummary struct {
	ID        int64     `json:"id"`
	Slug      string    `json:"slug"`
	Title     string    `json:"title"`
	Status    string    `json:"status"`
	SortOrder int       `json:"sortOrder"`
	UpdatedAt time.Time `json:"updatedAt"`
}

const (
	publicGuideColumns = "slug,title,subtitle,description,logo_url,status,main_url,sort_order"
	detailColumns      = publicGuideColumns + ",main_label,sub_url,sub_label,markdown_content"
	published          = " status IN ('PUBLISH','REDIRECT') "
	guideOrder         = " ORDER BY sort_order ASC,updated_at DESC,id DESC"
)

func (g *guideItem) targets() []any {
	return []any{&g.Slug, &g.Title, &g.Subtitle, &g.Description, &g.LogoURL, &g.Status, &g.MainURL, &g.SortOrder}
}

func (g *guide) targets() []any {
	return append(g.guideItem.targets(), &g.MainLabel, &g.SubURL, &g.SubLabel, &g.Markdown)
}

func guideError(err error) error {
	if errors.Is(err, sql.ErrNoRows) {
		return fail(404, "GUIDE_NOT_FOUND", "导航不存在或未发布")
	}
	var duplicate *mysql.MySQLError
	if errors.As(err, &duplicate) && duplicate.Number == 1062 {
		return bad("SLUG_ALREADY_EXISTS", "slug already exists")
	}
	return err
}

func (a *app) publicGuides(w http.ResponseWriter, r *http.Request) error {
	rows, err := a.db.QueryContext(r.Context(), "SELECT "+publicGuideColumns+" FROM guide_project WHERE"+published+guideOrder)
	if err != nil {
		return err
	}
	defer rows.Close()
	list := []guideItem{}
	for rows.Next() {
		var g guideItem
		if err = rows.Scan(g.targets()...); err != nil {
			return err
		}
		list = append(list, g)
	}
	if err = rows.Err(); err != nil {
		return err
	}
	return ok(w, list)
}

func (a *app) publicGuide(w http.ResponseWriter, r *http.Request) error {
	var g guide
	row := a.db.QueryRowContext(r.Context(), "SELECT "+detailColumns+" FROM guide_project WHERE slug=? AND"+published, r.PathValue("slug"))
	if err := row.Scan(g.targets()...); err != nil {
		return guideError(err)
	}
	return ok(w, g)
}

func (a *app) adminGuides(w http.ResponseWriter, r *http.Request, _ admin) error {
	rows, err := a.db.QueryContext(r.Context(), "SELECT id,slug,title,status,sort_order,updated_at FROM guide_project"+guideOrder)
	if err != nil {
		return err
	}
	defer rows.Close()
	list := []guideSummary{}
	for rows.Next() {
		var g guideSummary
		if err = rows.Scan(&g.ID, &g.Slug, &g.Title, &g.Status, &g.SortOrder, &g.UpdatedAt); err != nil {
			return err
		}
		list = append(list, g)
	}
	if err = rows.Err(); err != nil {
		return err
	}
	return ok(w, list)
}

type rowQuery interface {
	QueryRowContext(context.Context, string, ...any) *sql.Row
}

func readGuide(ctx context.Context, q rowQuery, id int64) (guideDetail, error) {
	var d guideDetail
	row := q.QueryRowContext(ctx, "SELECT "+detailColumns+",id,created_by,updated_by,created_at,updated_at FROM guide_project WHERE id=?", id)
	err := row.Scan(append(d.targets(), &d.ID, &d.CreatedBy, &d.UpdatedBy, &d.CreatedAt, &d.UpdatedAt)...)
	return d, guideError(err)
}

func (a *app) adminGuide(w http.ResponseWriter, r *http.Request, _ admin) error {
	id, err := idParam(r)
	if err != nil {
		return err
	}
	d, err := readGuide(r.Context(), a.db, id)
	if err != nil {
		return err
	}
	return ok(w, d)
}

var slugPattern = regexp.MustCompile("^[a-z0-9-]{2,64}$")

func validLink(s string) bool {
	if strings.ContainsAny(s, " \t\r\n\\") || strings.HasPrefix(s, "//") {
		return false
	}
	u, err := url.Parse(s)
	return err == nil && (strings.HasPrefix(s, "/") || ((u.Scheme == "https" || u.Scheme == "http") && u.Hostname() != ""))
}

func (g *guide) validate() error {
	fields := map[string]string{}
	g.Title = strings.TrimSpace(g.Title)
	g.Description = strings.TrimSpace(g.Description)
	if !slugPattern.MatchString(g.Slug) {
		fields["slug"] = "请使用 2 至 64 位小写字母、数字或连字符"
	}
	if g.Title == "" || utf8.RuneCountInString(g.Title) > 100 {
		fields["title"] = "标题须为 1 至 100 个字符"
	}
	if g.Description == "" || utf8.RuneCountInString(g.Description) > 300 {
		fields["description"] = "简介须为 1 至 300 个字符"
	}
	if g.SortOrder < 0 || g.SortOrder > 999999 {
		fields["sortOrder"] = "排序须在 0 至 999999 之间"
	}
	if g.Status != "DRAFT" && g.Status != "PUBLISH" && g.Status != "REDIRECT" {
		fields["status"] = "无效的状态"
	}
	for _, field := range []struct {
		name  string
		value **string
		limit int
		link  bool
	}{
		{"logoUrl", &g.LogoURL, 500, true}, {"mainUrl", &g.MainURL, 500, true}, {"subUrl", &g.SubURL, 500, true},
		{"mainLabel", &g.MainLabel, 100, false}, {"subLabel", &g.SubLabel, 100, false}, {"subtitle", &g.Subtitle, 120, false}, {"markdownContent", &g.Markdown, 50000, false},
	} {
		if *field.value == nil {
			continue
		}
		v := strings.TrimSpace(**field.value)
		if v == "" {
			*field.value = nil
			continue
		}
		*field.value = &v
		if utf8.RuneCountInString(v) > field.limit {
			fields[field.name] = "内容超长"
		}
		if field.link && !validLink(v) {
			fields[field.name] = "请填写 HTTP(S) 地址或站内路径"
		}
	}
	if len(fields) > 0 {
		return &failure{400, "VALIDATION_ERROR", "参数校验失败", fields}
	}
	if g.Status == "REDIRECT" {
		if g.MainURL == nil {
			return bad("MAIN_URL_REQUIRED", "直达导航需填写主链接")
		}
		g.MainLabel, g.SubURL, g.SubLabel, g.Markdown = nil, nil, nil, nil
	} else if g.Markdown == nil {
		return bad("MARKDOWN_REQUIRED", "请填写正文")
	}
	return nil
}

func (a *app) saveGuide(w http.ResponseWriter, r *http.Request, user admin) error {
	var g guide
	if err := readJSON(w, r, &g); err != nil {
		return err
	}
	if err := g.validate(); err != nil {
		return err
	}
	ctx := r.Context()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	args := []any{g.Slug, g.Title, g.Subtitle, g.Description, g.LogoURL, g.Status, g.MainURL, g.SortOrder, g.MainLabel, g.SubURL, g.SubLabel, g.Markdown, user.ID}
	var id int64
	if r.Method == "POST" {
		result, e := tx.ExecContext(ctx, "INSERT INTO guide_project ("+detailColumns+",updated_by,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", append(args, user.ID)...)
		if e != nil {
			return guideError(e)
		}
		id, err = result.LastInsertId()
	} else {
		id, err = idParam(r)
		if err != nil {
			return err
		}
		_, err = tx.ExecContext(ctx, `UPDATE guide_project SET slug=?,title=?,subtitle=?,description=?,logo_url=?,status=?,main_url=?,sort_order=?,
    main_label=?,sub_url=?,sub_label=?,markdown_content=?,updated_by=?,updated_at=NOW() WHERE id=?`, append(args, id)...)
	}
	if err != nil {
		return guideError(err)
	}
	d, err := readGuide(ctx, tx, id)
	if err != nil {
		return err
	}
	if err = tx.Commit(); err != nil {
		return err
	}
	return ok(w, d)
}
