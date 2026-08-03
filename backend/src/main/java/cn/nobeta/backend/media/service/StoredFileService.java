package cn.nobeta.backend.media.service;

import cn.nobeta.backend.auth.security.AdminUserPrincipal;
import cn.nobeta.backend.common.exception.BusinessException;
import cn.nobeta.backend.common.response.CursorPageResponse;
import cn.nobeta.backend.config.UploadProperties;
import cn.nobeta.backend.media.dto.StoredFileListItemResponse;
import cn.nobeta.backend.media.dto.StoredFileUploadResponse;
import cn.nobeta.backend.media.mapper.StoredFileMapper;
import cn.nobeta.backend.media.model.StoredFile;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Locale;

@Service
public class StoredFileService {

    private static final Logger log = LoggerFactory.getLogger(StoredFileService.class);

    private static final Logger log = LoggerFactory.getLogger(StoredFileService.class);

    private final StoredFileMapper storedFileMapper;
    private final MediaStorageService mediaStorageService;
    private final UploadProperties uploadProperties;

    public StoredFileService(
        StoredFileMapper storedFileMapper,
        MediaStorageService mediaStorageService,
        UploadProperties uploadProperties
    ) {
        this.storedFileMapper = storedFileMapper;
        this.mediaStorageService = mediaStorageService;
        this.uploadProperties = uploadProperties;
    }

    public CursorPageResponse<StoredFileListItemResponse> list(Long cursor, int requestedLimit) {
        int limit = Math.max(1, Math.min(requestedLimit, 48));
        List<StoredFile> rows = storedFileMapper.findPage(cursor, limit + 1);
        boolean hasMore = rows.size() > limit;
        List<StoredFile> pageRows = hasMore ? rows.subList(0, limit) : rows;
        List<StoredFileListItemResponse> items = pageRows.stream()
            .map(this::toListItem)
            .toList();
        Long nextCursor = hasMore && !pageRows.isEmpty() ? pageRows.get(pageRows.size() - 1).getId() : null;
        log.debug("Found {} stored files, hasMore={}", items.size(), hasMore);
        return new CursorPageResponse<>(items, nextCursor, hasMore);
    }

    public StoredFileUploadResponse upload(MultipartFile multipartFile, AdminUserPrincipal principal) {
        requirePrincipal(principal);
        requireFile(multipartFile);

        String originalFilename = StringUtils.cleanPath(multipartFile.getOriginalFilename() == null ? "" : multipartFile.getOriginalFilename());
        String extension = extractExtension(originalFilename);
        log.info("Uploading file: originalFilename={}, extension={}, size={}, contentType={}, uploadedBy={}",
            originalFilename, extension, multipartFile.getSize(), multipartFile.getContentType(), principal.getId());

        log.info("Uploading file: originalFilename={}, extension={}, size={}, contentType={}, uploadedBy={}",
            originalFilename, extension, multipartFile.getSize(), multipartFile.getContentType(), principal.getId());

        validateExtension(extension, uploadProperties.getFileAllowedExtensions(), "FILE_EXTENSION_NOT_ALLOWED");
        validateSize(multipartFile.getSize(), uploadProperties.getFileMaxFileSizeMb(), "FILE_TOO_LARGE");

        MediaStorageService.StoredObject storedObject = mediaStorageService.save(multipartFile, extension);
        log.info("File saved to disk: storageKey={}, path={}", storedObject.storageKey(), storedObject.path());

        StoredFile storedFile = new StoredFile();
        storedFile.setOriginalFilename(originalFilename);
        storedFile.setExtension(extension.isEmpty() ? null : extension.substring(1));
        storedFile.setContentType(resolveContentType(multipartFile));
        storedFile.setFileSize(storedObject.fileSize());
        storedFile.setStorageKey(storedObject.storageKey());
        storedFile.setUploadedBy(principal.getId());

        storedFileMapper.insert(storedFile);
        log.info("File record inserted: id={}, storageKey={}", storedFile.getId(), storedFile.getStorageKey());
        log.info("File record inserted: id={}, storageKey={}", storedFile.getId(), storedFile.getStorageKey());

        return new StoredFileUploadResponse(storedFile.getId(), downloadUrl(storedFile.getStorageKey()));
    }

    public StoredFile requireById(Long id) {
        StoredFile storedFile = storedFileMapper.findById(id);
        if (storedFile == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "FILE_NOT_FOUND", "文件不存在");
        }
        return storedFile;
    }

    public void deleteById(Long id) {
        log.info("Deleting file: id={}", id);
        log.info("Deleting file: id={}", id);
        StoredFile storedFile = requireById(id);
        Path path = mediaStorageService.resolve(storedFile.getStorageKey());
        try {
            boolean deleted = Files.deleteIfExists(path);
            log.info("File deleted from disk: path={}, deleted={}", path, deleted);
            boolean deleted = Files.deleteIfExists(path);
            log.info("File deleted from disk: path={}, deleted={}", path, deleted);
        } catch (IOException ex) {
            log.error("Failed to delete file: path={}, error={}", path, ex.getMessage(), ex);
            log.error("Failed to delete file: path={}, error={}", path, ex.getMessage(), ex);
            throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR, "FILE_DELETE_FAILED", "文件删除失败");
        }
        storedFileMapper.deleteById(id);
        log.info("File record deleted: id={}", id);
        log.info("File record deleted: id={}", id);
    }

    private StoredFileListItemResponse toListItem(StoredFile storedFile) {
        return new StoredFileListItemResponse(
            storedFile.getId(),
            storedFile.getOriginalFilename(),
            storedFile.getExtension(),
            storedFile.getContentType(),
            storedFile.getFileSize(),
            downloadUrl(storedFile.getStorageKey()),
            storedFile.getUploadedBy(),
            storedFile.getUploadedAt()
        );
    }

    private String downloadUrl(String storageKey) {
        if (storageKey != null && storageKey.startsWith("files/")) {
            storageKey = storageKey.substring("files/".length());
        }
        return "/f/" + storageKey;
    }

    private void requireFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "FILE_REQUIRED", "文件不能为空");
        }
    }

    private void requirePrincipal(AdminUserPrincipal principal) {
        if (principal == null) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "请先登录");
        }
    }

    private void validateExtension(String extension, List<String> allowedExtensions, String code) {
        if (allowedExtensions == null || allowedExtensions.isEmpty()) {
            return;
        }

        String normalized = extension == null ? "" : extension.replace(".", "").toLowerCase(Locale.ROOT);
        boolean allowed = allowedExtensions.stream()
            .map(value -> value == null ? "" : value.trim().toLowerCase(Locale.ROOT))
            .anyMatch(value -> value.equals(normalized));

        if (!allowed) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, code, "文件类型不被允许");
        }
    }

    private void validateSize(long fileSize, long maxFileSizeMb, String code) {
        if (maxFileSizeMb > 0 && fileSize > maxFileSizeMb * 1024 * 1024) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, code, "文件过大");
        }
    }

    private String extractExtension(String originalFilename) {
        if (originalFilename == null || originalFilename.isBlank()) {
            return "";
        }

        int index = originalFilename.lastIndexOf('.');
        if (index < 0 || index == originalFilename.length() - 1) {
            return "";
        }
        return originalFilename.substring(index).toLowerCase(Locale.ROOT);
    }

    private String resolveContentType(MultipartFile file) {
        String contentType = file.getContentType();
        return contentType == null || contentType.isBlank() ? MediaType.APPLICATION_OCTET_STREAM_VALUE : contentType;
    }
}
