package cn.nobeta.backend.media.controller;

import cn.nobeta.backend.common.response.ApiResponse;
import cn.nobeta.backend.common.response.CursorPageResponse;
import cn.nobeta.backend.media.dto.GalleryImageListItemResponse;
import cn.nobeta.backend.media.service.GalleryImageService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/public/gallery-images")
public class PublicGalleryController {

    private final GalleryImageService galleryImageService;

    public PublicGalleryController(GalleryImageService galleryImageService) {
        this.galleryImageService = galleryImageService;
    }

    @GetMapping
    public ApiResponse<CursorPageResponse<GalleryImageListItemResponse>> galleryImages(
        @RequestParam(required = false) Long cursor,
        @RequestParam(defaultValue = "24") int limit,
        @RequestParam(required = false) String q,
        @RequestParam(required = false) String tag,
        @RequestParam(defaultValue = "newest") String sort
    ) {
        return ApiResponse.success(galleryImageService.list(cursor, limit, q, tag, sort, true));
    }

    @GetMapping("/{id}")
    public ApiResponse<GalleryImageListItemResponse> galleryImage(@PathVariable Long id) {
        return ApiResponse.success(galleryImageService.publicImage(id));
    }

    @GetMapping("/tags")
    public ApiResponse<List<String>> tags() {
        return ApiResponse.success(galleryImageService.tags(false));
    }
}
