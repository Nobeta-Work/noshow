package main

import (
	"container/list"
	"net/http"
	"regexp"
	"strings"
	"sync"
	"time"
)

var visitPattern = regexp.MustCompile("^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$")

type visit struct {
	id string
	at time.Time
}

type presence struct {
	mu    sync.Mutex
	order list.List
	byID  map[string]*list.Element
}

func (p *presence) get(w http.ResponseWriter, r *http.Request) error {
	return ok(w, map[string]int{"online": p.online(r.Header.Get("X-Noshow-Visit"), time.Now())})
}

func (p *presence) online(id string, now time.Time) int {
	id = strings.ToLower(id)
	p.mu.Lock()
	defer p.mu.Unlock()
	if p.byID == nil {
		p.byID = make(map[string]*list.Element)
	}
	for e := p.order.Front(); e != nil && now.Sub(e.Value.(visit).at) >= 45*time.Second; e = p.order.Front() {
		delete(p.byID, p.order.Remove(e).(visit).id)
	}
	if visitPattern.MatchString(id) {
		if old := p.byID[id]; old != nil {
			p.order.Remove(old)
		}
		p.byID[id] = p.order.PushBack(visit{id, now})
		if p.order.Len() > 10000 {
			delete(p.byID, p.order.Remove(p.order.Front()).(visit).id)
		}
	}
	return len(p.byID)
}
