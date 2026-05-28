package online.faramita.backend.media.controller;

import online.faramita.backend.common.response.ApiResponse;
import online.faramita.backend.media.dto.GalleryImageListItemResponse;
import online.faramita.backend.media.service.GalleryImageService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.core.io.Resource;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PublicGalleryController {

    private final GalleryImageService galleryImageService;
    private final online.faramita.backend.media.service.StoredFileService storedFileService;

    public PublicGalleryController(
        GalleryImageService galleryImageService,
        online.faramita.backend.media.service.StoredFileService storedFileService
    ) {
        this.galleryImageService = galleryImageService;
        this.storedFileService = storedFileService;
    }

    @GetMapping("/public/gallery-images")
    public ApiResponse<List<GalleryImageListItemResponse>> galleryImages() {
        return ApiResponse.success(galleryImageService.list());
    }

    @GetMapping("/images/{id}/download")
    public ResponseEntity<Resource> downloadImage(@PathVariable Long id) {
        return galleryImageService.download(id);
    }

    @GetMapping("/files/{id}/download")
    public ResponseEntity<Resource> downloadFile(@PathVariable Long id) {
        return storedFileService.download(id);
    }
}
