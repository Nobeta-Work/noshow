package online.faramita.backend.media.controller;

import online.faramita.backend.auth.security.AdminUserPrincipal;
import online.faramita.backend.common.response.ApiResponse;
import online.faramita.backend.media.dto.StoredFileListItemResponse;
import online.faramita.backend.media.dto.StoredFileUploadResponse;
import online.faramita.backend.media.service.StoredFileService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/admin/files")
public class AdminStoredFileController {

    private final StoredFileService storedFileService;

    public AdminStoredFileController(StoredFileService storedFileService) {
        this.storedFileService = storedFileService;
    }

    @GetMapping
    public ApiResponse<List<StoredFileListItemResponse>> list() {
        return ApiResponse.success(storedFileService.list());
    }

    @PostMapping
    public ApiResponse<StoredFileUploadResponse> upload(
        @RequestParam("file") MultipartFile file,
        @AuthenticationPrincipal AdminUserPrincipal principal
    ) {
        return ApiResponse.success("文件上传成功", storedFileService.upload(file, principal));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        storedFileService.deleteById(id);
        return ApiResponse.success("文件已删除", null);
    }
}
