package online.faramita.backend.media.controller;

import online.faramita.backend.auth.security.AdminUserPrincipal;
import online.faramita.backend.common.response.ApiResponse;
import online.faramita.backend.media.dto.GalleryImageListItemResponse;
import online.faramita.backend.media.dto.GalleryImageUploadResponse;
import online.faramita.backend.media.service.GalleryImageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/images")
public class AdminGalleryImageController {

    private static final Logger log = LoggerFactory.getLogger(AdminGalleryImageController.class);
    private final GalleryImageService galleryImageService;

    public AdminGalleryImageController(GalleryImageService galleryImageService) {
        this.galleryImageService = galleryImageService;
    }

    @GetMapping
    public ApiResponse<List<GalleryImageListItemResponse>> list() {
        log.debug("GET /api/admin/images");
        return ApiResponse.success(galleryImageService.list());
    }

    @PostMapping
    public ApiResponse<GalleryImageUploadResponse> upload(
        @RequestParam("file") MultipartFile file,
        @RequestParam(value = "width", required = false) Integer width,
        @RequestParam(value = "height", required = false) Integer height,
        @AuthenticationPrincipal AdminUserPrincipal principal
    ) {
        log.info("POST /api/admin/images: filename={}, size={}", file.getOriginalFilename(), file.getSize());
        return ApiResponse.success("图片上传成功", galleryImageService.upload(file, width, height, principal));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        log.info("DELETE /api/admin/images/{}", id);
        galleryImageService.deleteById(id);
        return ApiResponse.success("图片已删除", null);
    }

    @PatchMapping("/{id}")
    public ApiResponse<Void> updateDisplayName(
        @PathVariable Long id,
        @RequestBody Map<String, String> body
    ) {
        log.info("PATCH /api/admin/images/{}: displayName={}", id, body.get("displayName"));
        galleryImageService.updateDisplayName(id, body.get("displayName"));
        return ApiResponse.success("展示名已更新", null);
    }
}
