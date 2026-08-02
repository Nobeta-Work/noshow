package cn.nobeta.backend.media.controller;

import cn.nobeta.backend.common.response.ApiResponse;
import cn.nobeta.backend.common.response.CursorPageResponse;
import cn.nobeta.backend.media.dto.GalleryImageListItemResponse;
import cn.nobeta.backend.media.service.GalleryImageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class PublicGalleryController {

    private static final Logger log = LoggerFactory.getLogger(PublicGalleryController.class);
    private final GalleryImageService galleryImageService;

    public PublicGalleryController(GalleryImageService galleryImageService) {
        this.galleryImageService = galleryImageService;
    }

    @GetMapping("/public/gallery-images")
    public ApiResponse<CursorPageResponse<GalleryImageListItemResponse>> galleryImages(
        @RequestParam(required = false) Long cursor,
        @RequestParam(defaultValue = "24") int limit
    ) {
        log.debug("GET /api/public/gallery-images");
        return ApiResponse.success(galleryImageService.list(cursor, limit));
    }
}
