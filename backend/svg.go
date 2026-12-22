package main

import (
	"bufio"
	"bytes"
	"encoding/xml"
	"io"
	"regexp"
	"strings"
)

const svgNS = "http://www.w3.org/2000/svg"
const mediaPolicy = "sandbox; default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"

func words(s string) map[string]bool {
	result := map[string]bool{}
	for _, v := range strings.Fields(s) {
		result[v] = true
	}
	return result
}

// Preserve the original vector file. Only local fragment references are
// accepted. Documents are also sandboxed on direct navigation, including
// previously stored files that never went through this validator.
var svgElements = words(`svg g defs symbol use view title desc metadata switch
 path rect circle ellipse line polyline polygon text tspan textPath
 linearGradient radialGradient stop pattern clipPath mask marker filter
 feBlend feColorMatrix feComponentTransfer feComposite feConvolveMatrix
 feDiffuseLighting feDisplacementMap feDistantLight feDropShadow feFlood
 feFuncA feFuncB feFuncG feFuncR feGaussianBlur feMerge feMergeNode
 feMorphology feOffset fePointLight feSpecularLighting feSpotLight
 feTile feTurbulence style animate animateTransform animateMotion mpath set`)
var animatedFields = words(`transform opacity fill fill-opacity stroke stroke-opacity stroke-width stroke-dasharray
 stroke-dashoffset color d points x y x1 x2 y1 y2 cx cy r rx ry width height offset stop-color stop-opacity visibility`)
var localPaint = regexp.MustCompile(`(?i)url\(\s*["']?#[^()"'\s]+["']?\s*\)`)
var cssComment = regexp.MustCompile(`(?s)/\*.*?\*/`)

func safeStyle(value string) bool {
	v := strings.ToLower(cssComment.ReplaceAllString(value, ""))
	return !strings.ContainsAny(v, "\\") && !strings.Contains(v, "@import") && !strings.Contains(localPaint.ReplaceAllString(v, ""), "url(")
}

func validateSVG(src io.Reader) error {
	invalid := bad("INVALID_SVG", "请上传有效的独立 SVG，移除脚本、外部资源和不支持的元素")
	input := bufio.NewReader(src)
	if prefix, _ := input.Peek(3); bytes.Equal(prefix, []byte{0xef, 0xbb, 0xbf}) {
		input.Discard(3)
	}
	dec := xml.NewDecoder(input)
	depth, nodes := 0, 0
	var style strings.Builder
	var inStyle, declared bool
	for {
		tok, err := dec.Token()
		if err == io.EOF {
			break
		}
		if err != nil {
			return invalid
		}
		switch v := tok.(type) {
		case xml.Directive:
			return invalid
		case xml.ProcInst:
			if v.Target != "xml" || nodes > 0 || declared {
				return invalid
			}
			declared = true
		case xml.StartElement:
			if depth == 0 && (nodes != 0 || v.Name.Local != "svg") {
				return invalid
			}
			depth++
			nodes++
			if depth > 128 || nodes > 200000 || inStyle || v.Name.Space != svgNS || !svgElements[v.Name.Local] {
				return invalid
			}
			inStyle = v.Name.Local == "style"
			seen := make(map[xml.Name]bool, len(v.Attr))
			for _, attr := range v.Attr {
				if seen[attr.Name] {
					return invalid
				}
				seen[attr.Name] = true
				if attr.Name.Space == "xmlns" || attr.Name.Local == "xmlns" {
					continue
				}
				k := strings.ToLower(attr.Name.Local)
				value := strings.TrimSpace(attr.Value)
				if strings.HasPrefix(k, "on") || k == "base" || k == "src" || k == "href" && !strings.HasPrefix(value, "#") {
					return invalid
				}
				if k == "attributename" && !animatedFields[value] {
					return invalid
				}
				if (k == "style" || strings.ContainsAny(value, "(\\")) && !safeStyle(value) {
					return invalid
				}
			}
		case xml.CharData:
			if depth == 0 && len(bytes.TrimSpace(v)) != 0 {
				return invalid
			}
			if inStyle {
				style.Write(v)
			}
		case xml.EndElement:
			if inStyle {
				if !safeStyle(style.String()) {
					return invalid
				}
				style.Reset()
				inStyle = false
			}
			depth--
		}
	}
	if nodes == 0 || depth != 0 {
		return invalid
	}
	return nil
}
