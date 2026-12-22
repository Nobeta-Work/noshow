package main

import (
	"context"
	"database/sql"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"
)

type page[T any] struct {
	Items []T    `json:"items"`
	Next  *int64 `json:"nextCursor"`
	More  bool   `json:"hasMore"`
}

func paginate[T any](items []T, limit int, id func(T) int64) page[T] {
	p := page[T]{Items: items}
	if len(items) > limit {
		p.Items = items[:limit]
		cursor := id(items[limit-1])
		p.Next = &cursor
		p.More = true
	}
	return p
}

func pagination(q url.Values, def int) (limit int, cursor int64, err error) {
	limit = def
	if v := q.Get("limit"); v != "" {
		n, e := strconv.Atoi(v)
		if e != nil {
			return 0, 0, bad("INVALID_LIMIT", "无效的分页大小")
		}
		limit = max(1, min(n, 48))
	}
	if v := q.Get("cursor"); v != "" {
		cursor, err = strconv.ParseInt(v, 10, 64)
		if err != nil || cursor < 1 {
			return 0, 0, bad("INVALID_CURSOR", "无效的分页游标")
		}
	}
	return
}

type imageItem struct {
	ID          int64     `json:"id"`
	Original    string    `json:"originalFilename"`
	Display     string    `json:"displayName"`
	Tags        []string  `json:"tags"`
	Shown       bool      `json:"shown"`
	ContentType string    `json:"contentType"`
	Size        int64     `json:"fileSize"`
	Width       int       `json:"width"`
	Height      int       `json:"height"`
	URL         string    `json:"downloadUrl"`
	UploadedBy  int64     `json:"uploadedBy"`
	UploadedAt  time.Time `json:"uploadedAt"`
}

const titleExpr = "COALESCE(NULLIF(TRIM(g.display_name), ''), g.original_filename)"
const imageColumns = "g.id,g.original_filename," + titleExpr + " AS display_name,g.shown,g.content_type,g.file_size,g.width,g.height,g.storage_key,g.uploaded_by,g.uploaded_at"

// Limit rows before joining all tags. Title pagination needs a tie-breaker and
// the same visibility rule for the cursor row as for the result set.
func imageQuery(q url.Values, public bool) (string, []any, int, error) {
	def := 32
	if public {
		def = 24
	}
	limit, cursor, err := pagination(q, def)
	if err != nil {
		return "", nil, 0, err
	}
	var shown *bool
	if public {
		shown = &public
	} else if v := q.Get("shown"); v != "" {
		b, e := strconv.ParseBool(v)
		if e != nil {
			return "", nil, 0, bad("INVALID_SHOWN", "无效的展出状态")
		}
		shown = &b
	}
	from := " FROM gallery_image g"
	order := "id DESC"
	var args []any
	where := []string{"1=1"}
	add := func(s string, vals ...any) { where = append(where, s); args = append(args, vals...) }
	switch q.Get("sort") {
	case "", "newest":
		if cursor > 0 {
			add("g.id < ?", cursor)
		}
	case "oldest":
		order = "id ASC"
		if cursor > 0 {
			add("g.id > ?", cursor)
		}
	case "title":
		order = "display_name ASC,id ASC"
		if cursor > 0 {
			from += " CROSS JOIN (SELECT g.id AS anchor_id," + titleExpr + " AS anchor_title FROM gallery_image g WHERE g.id=?"
			args = append(args, cursor)
			if shown != nil {
				from += " AND g.shown=?"
				args = append(args, *shown)
			}
			from += ") anchor"
			add("(" + titleExpr + ",g.id) > (anchor.anchor_title,anchor.anchor_id)")
		}
	default:
		return "", nil, 0, bad("INVALID_SORT", "不支持的图片排序方式")
	}
	if shown != nil {
		add("g.shown=?", *shown)
	}
	if tag := strings.TrimSpace(q.Get("tag")); tag != "" {
		add("EXISTS (SELECT 1 FROM gallery_image_tag t WHERE t.image_id=g.id AND t.tag=?)", tag)
	}
	if term := strings.TrimSpace(q.Get("q")); term != "" {
		add(`(LOCATE(?,g.display_name)>0 OR LOCATE(?,g.original_filename)>0 OR
     EXISTS (SELECT 1 FROM gallery_image_tag t WHERE t.image_id=g.id AND LOCATE(LOWER(?),LOWER(t.tag))>0))`, term, term, term)
	}
	inner := "SELECT " + imageColumns + from + " WHERE " + strings.Join(where, " AND ") + " ORDER BY " + order + " LIMIT ?"
	sql := "SELECT page.*,labels.tag FROM (" + inner + ") page LEFT JOIN gallery_image_tag labels ON labels.image_id=page.id ORDER BY " + order + ",labels.sort_order ASC"
	return sql, append(args, limit+1), limit, nil
}

func (a *app) queryImages(ctx context.Context, query string, args ...any) ([]imageItem, error) {
	rows, err := a.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []imageItem{}
	for rows.Next() {
		var i imageItem
		var key string
		var tag sql.NullString
		if err = rows.Scan(&i.ID, &i.Original, &i.Display, &i.Shown, &i.ContentType, &i.Size, &i.Width, &i.Height, &key, &i.UploadedBy, &i.UploadedAt, &tag); err != nil {
			return nil, err
		}
		if len(items) == 0 || items[len(items)-1].ID != i.ID {
			i.URL = "/i/" + strings.TrimPrefix(key, "gallery/")
			i.Tags = []string{}
			items = append(items, i)
		}
		last := &items[len(items)-1]
		if tag.Valid {
			last.Tags = append(last.Tags, tag.String)
		}
	}
	return items, rows.Err()
}

func (a *app) gallery(w http.ResponseWriter, r *http.Request, public bool) error {
	query, args, limit, err := imageQuery(r.URL.Query(), public)
	if err != nil {
		return err
	}
	items, err := a.queryImages(r.Context(), query, args...)
	if err != nil {
		return err
	}
	return ok(w, paginate(items, limit, func(i imageItem) int64 { return i.ID }))
}

func (a *app) publicGallery(w http.ResponseWriter, r *http.Request) error {
	return a.gallery(w, r, true)
}

func (a *app) adminGallery(w http.ResponseWriter, r *http.Request, _ admin) error {
	return a.gallery(w, r, false)
}

func imageMissing() error { return fail(404, "IMAGE_NOT_FOUND", "图片不存在") }
func (a *app) publicImage(w http.ResponseWriter, r *http.Request) error {
	id, err := idParam(r)
	if err != nil {
		return err
	}
	images, err := a.queryImages(r.Context(), "SELECT "+imageColumns+`,labels.tag FROM gallery_image g
 LEFT JOIN gallery_image_tag labels ON labels.image_id=g.id WHERE g.id=? AND g.shown=1 ORDER BY labels.sort_order`, id)
	if err != nil {
		return err
	}
	if len(images) == 0 || !images[0].Shown {
		return imageMissing()
	}
	return ok(w, images[0])
}

func (a *app) tags(w http.ResponseWriter, r *http.Request, public bool) error {
	q := "SELECT DISTINCT t.tag FROM gallery_image_tag t"
	if public {
		q += " JOIN gallery_image g ON t.image_id=g.id AND g.shown=1"
	}
	rows, err := a.db.QueryContext(r.Context(), q+" ORDER BY t.tag")
	if err != nil {
		return err
	}
	defer rows.Close()
	tags := []string{}
	for rows.Next() {
		var t string
		if err = rows.Scan(&t); err != nil {
			return err
		}
		tags = append(tags, t)
	}
	if err = rows.Err(); err != nil {
		return err
	}
	return ok(w, tags)
}

func (a *app) publicTags(w http.ResponseWriter, r *http.Request) error { return a.tags(w, r, true) }
func (a *app) adminTags(w http.ResponseWriter, r *http.Request, _ admin) error {
	return a.tags(w, r, false)
}

func (a *app) metadata(w http.ResponseWriter, r *http.Request, _ admin) error {
	id, err := idParam(r)
	if err != nil {
		return err
	}
	var data struct {
		DisplayName string
		Tags        []string
		Shown       *bool
	}
	if err = readJSON(w, r, &data); err != nil {
		return err
	}
	name := strings.TrimSpace(data.DisplayName)
	if name == "" {
		return bad("DISPLAY_NAME_REQUIRED", "展示名不能为空")
	}
	if utf8.RuneCountInString(name) > 255 {
		return bad("DISPLAY_NAME_TOO_LONG", "展示名最多 255 个字符")
	}
	if len(data.Tags) > 32 {
		return bad("TOO_MANY_TAGS", "每张图片最多 32 个标签")
	}
	seen := map[string]bool{}
	tags := []string{}
	for _, v := range data.Tags {
		t := strings.TrimSpace(v)
		if t == "" || utf8.RuneCountInString(t) > 64 {
			return bad("INVALID_TAG", "标签须为 1 至 64 个字符")
		}
		if !seen[t] {
			seen[t] = true
			tags = append(tags, t)
		}
	}
	ctx := r.Context()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	// CLIENT_FOUND_ROWS distinguishes missing images from unchanged metadata.
	res, err := tx.ExecContext(ctx, "UPDATE gallery_image SET display_name=?,shown=COALESCE(?,shown) WHERE id=?", name, data.Shown, id)
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return imageMissing()
	}
	if data.Tags != nil {
		if _, err = tx.ExecContext(ctx, "DELETE FROM gallery_image_tag WHERE image_id=?", id); err != nil {
			return err
		}
		if len(tags) > 0 {
			var args []any
			for sort, tag := range tags {
				args = append(args, id, tag, sort)
			}
			values := strings.TrimSuffix(strings.Repeat("(?,?,?),", len(tags)), ",")
			if _, err = tx.ExecContext(ctx, "INSERT INTO gallery_image_tag(image_id,tag,sort_order) VALUES "+values, args...); err != nil {
				return err
			}
		}
	}
	if err = tx.Commit(); err != nil {
		return err
	}
	return ok(w, nil)
}
