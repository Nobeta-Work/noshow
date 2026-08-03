package cn.nobeta.backend.media.controller;

import cn.nobeta.backend.auth.security.AdminUserPrincipal;
import cn.nobeta.backend.common.response.ApiResponse;
import cn.nobeta.backend.common.response.CursorPageResponse;
import cn.nobeta.backend.media.dto.StoredFileListItemResponse;
import cn.nobeta.backend.media.dto.StoredFileUploadResponse;
import cn.nobeta.backend.media.service.StoredFileService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin/files")
public class AdminStoredFileController {

    private static final Logger log = LoggerFactory.getLogger(AdminStoredFileController.class);
    private static final Logger log = LoggerFactory.getLogger(AdminStoredFileController.class);
    private final StoredFileService storedFileService;

    public AdminStoredFileController(StoredFileService storedFileService) {
        this.storedFileService = storedFileService;
    }

    @GetMapping
    public ApiResponse<CursorPageResponse<StoredFileListItemResponse>> list(
        @RequestParam(required = false) Long cursor,
        @RequestParam(defaultValue = "32") int limit
    ) {
        log.debug("GET /api/admin/files");
        return ApiResponse.success(storedFileService.list(cursor, limit));
    }

    @PostMapping
    public ApiResponse<StoredFileUploadResponse> upload(
        @RequestParam("file") MultipartFile file,
        @AuthenticationPrincipal AdminUserPrincipal principal
    ) {
        log.info("POST /api/admin/files: filename={}, size={}", file.getOriginalFilename(), file.getSize());
        log.info("POST /api/admin/files: filename={}, size={}", file.getOriginalFilename(), file.getSize());
        return ApiResponse.success("文件上传成功", storedFileService.upload(file, principal));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        log.info("DELETE /api/admin/files/{}", id);
        log.info("DELETE /api/admin/files/{}", id);
        storedFileService.deleteById(id);
        return ApiResponse.success("文件已删除", null);
    }
}
