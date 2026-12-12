package cn.nobeta.backend.media.controller;

import cn.nobeta.backend.auth.security.AdminUserPrincipal;
import cn.nobeta.backend.common.response.ApiResponse;
import cn.nobeta.backend.common.response.CursorPageResponse;
import cn.nobeta.backend.media.dto.GalleryImageListItemResponse;
import cn.nobeta.backend.media.dto.GalleryImageMetadataRequest;
import cn.nobeta.backend.media.dto.GalleryImageUploadResponse;
import cn.nobeta.backend.media.service.GalleryImageService;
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

@RestController
@RequestMapping("/api/admin/images")
public class AdminGalleryImageController {

    private static final Logger log = LoggerFactory.getLogger(AdminGalleryImageController.class);
    private final GalleryImageService galleryImageService;

    public AdminGalleryImageController(GalleryImageService galleryImageService) {
        this.galleryImageService = galleryImageService;
    }

    @GetMapping
    public ApiResponse<CursorPageResponse<GalleryImageListItemResponse>> list(
        @RequestParam(required = false) Long cursor,
        @RequestParam(defaultValue = "32") int limit,
        @RequestParam(required = false) String q,
        @RequestParam(required = false) String tag,
        @RequestParam(defaultValue = "newest") String sort,
        @RequestParam(required = false) Boolean shown
    ) {
        return ApiResponse.success(galleryImageService.list(cursor, limit, q, tag, sort, shown));
    }

    @GetMapping("/tags")
    public ApiResponse<List<String>> tags() {
        return ApiResponse.success(galleryImageService.tags(true));
    }

    @PostMapping
    public ApiResponse<GalleryImageUploadResponse> upload(
        @RequestParam("file") MultipartFile file,
        @RequestParam(value = "width", required = false) Integer width,
        @RequestParam(value = "height", required = false) Integer height,
        @RequestParam(value = "shown", defaultValue = "false") boolean shown,
        @AuthenticationPrincipal AdminUserPrincipal principal
    ) {
        log.info("POST /api/admin/images: filename={}, size={}", file.getOriginalFilename(), file.getSize());
        return ApiResponse.success("图片上传成功", galleryImageService.upload(file, width, height, shown, principal));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        log.info("DELETE /api/admin/images/{}", id);
        galleryImageService.deleteById(id);
        return ApiResponse.success("图片已删除", null);
    }

    @PatchMapping("/{id}")
    public ApiResponse<Void> updateMetadata(
        @PathVariable Long id,
        @RequestBody GalleryImageMetadataRequest body
    ) {
        galleryImageService.updateMetadata(id, body);
        return ApiResponse.success("图片信息已更新", null);
    }
}
