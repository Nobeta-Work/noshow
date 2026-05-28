package online.faramita.backend.media.controller;

import online.faramita.backend.auth.security.AdminUserPrincipal;
import online.faramita.backend.common.response.ApiResponse;
import online.faramita.backend.media.dto.GalleryImageListItemResponse;
import online.faramita.backend.media.dto.GalleryImageUploadResponse;
import online.faramita.backend.media.service.GalleryImageService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/admin/images")
public class AdminGalleryImageController {

    private final GalleryImageService galleryImageService;

    public AdminGalleryImageController(GalleryImageService galleryImageService) {
        this.galleryImageService = galleryImageService;
    }

    @GetMapping
    public ApiResponse<List<GalleryImageListItemResponse>> list() {
        return ApiResponse.success(galleryImageService.list());
    }

    @PostMapping
    public ApiResponse<GalleryImageUploadResponse> upload(
        @RequestParam("file") MultipartFile file,
        @RequestParam(value = "width", required = false) Integer width,
        @RequestParam(value = "height", required = false) Integer height,
        @AuthenticationPrincipal AdminUserPrincipal principal
    ) {
        return ApiResponse.success("图片上传成功", galleryImageService.upload(file, width, height, principal));
    }
}
