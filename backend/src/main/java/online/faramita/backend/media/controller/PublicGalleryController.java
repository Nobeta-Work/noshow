package online.faramita.backend.media.controller;

import online.faramita.backend.common.response.ApiResponse;
import online.faramita.backend.media.dto.GalleryImageListItemResponse;
import online.faramita.backend.media.service.GalleryImageService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PublicGalleryController {

    private final GalleryImageService galleryImageService;

    public PublicGalleryController(GalleryImageService galleryImageService) {
        this.galleryImageService = galleryImageService;
    }

    @GetMapping("/public/gallery-images")
    public ApiResponse<List<GalleryImageListItemResponse>> galleryImages() {
        return ApiResponse.success(galleryImageService.list());
    }
}
