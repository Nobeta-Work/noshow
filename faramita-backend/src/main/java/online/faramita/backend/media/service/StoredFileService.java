package online.faramita.backend.media.service;

import online.faramita.backend.auth.security.AdminUserPrincipal;
import online.faramita.backend.common.exception.BusinessException;
import online.faramita.backend.config.UploadProperties;
import online.faramita.backend.media.dto.StoredFileListItemResponse;
import online.faramita.backend.media.dto.StoredFileUploadResponse;
import online.faramita.backend.media.mapper.StoredFileMapper;
import online.faramita.backend.media.model.StoredFile;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Locale;

@Service
public class StoredFileService {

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

    public List<StoredFileListItemResponse> list() {
        return storedFileMapper.findAll().stream()
            .map(this::toListItem)
            .toList();
    }

    public StoredFileUploadResponse upload(MultipartFile multipartFile, AdminUserPrincipal principal) {
        requirePrincipal(principal);
        requireFile(multipartFile);

        String originalFilename = StringUtils.cleanPath(multipartFile.getOriginalFilename() == null ? "" : multipartFile.getOriginalFilename());
        String extension = extractExtension(originalFilename);
        validateExtension(extension, uploadProperties.getFileAllowedExtensions(), "FILE_EXTENSION_NOT_ALLOWED");
        validateSize(multipartFile.getSize(), uploadProperties.getFileMaxFileSizeMb(), "FILE_TOO_LARGE");

        MediaStorageService.StoredObject storedObject = mediaStorageService.save(multipartFile, "files", extension);

        StoredFile storedFile = new StoredFile();
        storedFile.setOriginalFilename(originalFilename);
        storedFile.setExtension(extension.isEmpty() ? null : extension.substring(1));
        storedFile.setContentType(resolveContentType(multipartFile));
        storedFile.setFileSize(storedObject.fileSize());
        storedFile.setStorageKey(storedObject.storageKey());
        storedFile.setUploadedBy(principal.getId());

        storedFileMapper.insert(storedFile);

        return new StoredFileUploadResponse(storedFile.getId(), downloadUrl(storedFile.getId()));
    }

    public StoredFile requireById(Long id) {
        StoredFile storedFile = storedFileMapper.findById(id);
        if (storedFile == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "FILE_NOT_FOUND", "文件不存在");
        }
        return storedFile;
    }

    public ResponseEntity<Resource> download(Long id) {
        StoredFile storedFile = requireById(id);
        Path path = mediaStorageService.resolve(storedFile.getStorageKey());
        if (!Files.exists(path)) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "FILE_MISSING", "文件不存在");
        }

        Resource resource = new FileSystemResource(path);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentDisposition(ContentDisposition.attachment()
            .filename(storedFile.getOriginalFilename(), StandardCharsets.UTF_8)
            .build());
        headers.setContentType(MediaType.parseMediaType(storedFile.getContentType()));
        headers.setContentLength(storedFile.getFileSize());

        return new ResponseEntity<>(resource, headers, HttpStatus.OK);
    }

    private StoredFileListItemResponse toListItem(StoredFile storedFile) {
        return new StoredFileListItemResponse(
            storedFile.getId(),
            storedFile.getOriginalFilename(),
            storedFile.getExtension(),
            storedFile.getContentType(),
            storedFile.getFileSize(),
            downloadUrl(storedFile.getId()),
            storedFile.getUploadedBy(),
            storedFile.getUploadedAt()
        );
    }

    private String downloadUrl(Long id) {
        return "/api/files/" + id + "/download";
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
