package cn.nobeta.backend.media.controller;

import cn.nobeta.backend.common.response.ApiResponse;
import cn.nobeta.backend.media.dto.GalleryImageListItemResponse;
import cn.nobeta.backend.media.service.GalleryImageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PublicGalleryController {

    private static final Logger log = LoggerFactory.getLogger(PublicGalleryController.class);
    private final GalleryImageService galleryImageService;

    public PublicGalleryController(GalleryImageService galleryImageService) {
        this.galleryImageService = galleryImageService;
    }

    @GetMapping("/public/gallery-images")
    public ApiResponse<List<GalleryImageListItemResponse>> galleryImages() {
        log.debug("GET /api/public/gallery-images");
        return ApiResponse.success(galleryImageService.list());
    }
}
