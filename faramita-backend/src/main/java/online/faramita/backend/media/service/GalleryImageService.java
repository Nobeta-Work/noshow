package online.faramita.backend.media.service;

import online.faramita.backend.auth.security.AdminUserPrincipal;
import online.faramita.backend.common.exception.BusinessException;
import online.faramita.backend.config.UploadProperties;
import online.faramita.backend.media.dto.GalleryImageListItemResponse;
import online.faramita.backend.media.dto.GalleryImageUploadResponse;
import online.faramita.backend.media.mapper.GalleryImageMapper;
import online.faramita.backend.media.model.GalleryImage;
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
public class GalleryImageService {

    private final GalleryImageMapper galleryImageMapper;
    private final MediaStorageService mediaStorageService;
    private final UploadProperties uploadProperties;

    public GalleryImageService(
        GalleryImageMapper galleryImageMapper,
        MediaStorageService mediaStorageService,
        UploadProperties uploadProperties
    ) {
        this.galleryImageMapper = galleryImageMapper;
        this.mediaStorageService = mediaStorageService;
        this.uploadProperties = uploadProperties;
    }

    public List<GalleryImageListItemResponse> list() {
        return galleryImageMapper.findAll().stream()
            .map(this::toListItem)
            .toList();
    }

    public GalleryImageUploadResponse upload(
        MultipartFile multipartFile,
        Integer width,
        Integer height,
        AdminUserPrincipal principal
    ) {
        requirePrincipal(principal);
        requireFile(multipartFile);

        String originalFilename = StringUtils.cleanPath(multipartFile.getOriginalFilename() == null ? "" : multipartFile.getOriginalFilename());
        String extension = extractExtension(originalFilename);
        validateExtension(extension, uploadProperties.getImageAllowedExtensions(), "IMAGE_EXTENSION_NOT_ALLOWED");
        validateSize(multipartFile.getSize(), uploadProperties.getImageMaxFileSizeMb(), "IMAGE_TOO_LARGE");

        MediaStorageService.StoredObject storedObject = mediaStorageService.save(multipartFile, "gallery", extension);

        GalleryImage galleryImage = new GalleryImage();
        galleryImage.setOriginalFilename(originalFilename);
        galleryImage.setDisplayName(originalFilename);
        galleryImage.setContentType(resolveContentType(multipartFile));
        galleryImage.setFileSize(storedObject.fileSize());
        galleryImage.setWidth(width);
        galleryImage.setHeight(height);
        galleryImage.setStorageKey(storedObject.storageKey());
        galleryImage.setUploadedBy(principal.getId());

        galleryImageMapper.insert(galleryImage);
        return new GalleryImageUploadResponse(galleryImage.getId(), downloadUrl(galleryImage));
    }

    public GalleryImage requireById(Long id) {
        GalleryImage galleryImage = galleryImageMapper.findById(id);
        if (galleryImage == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "IMAGE_NOT_FOUND", "图片不存在");
        }
        return galleryImage;
    }

    public ResponseEntity<Resource> download(Long id) {
        GalleryImage galleryImage = requireById(id);
        Path path = mediaStorageService.resolve(galleryImage.getStorageKey());
        if (!Files.exists(path)) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "IMAGE_MISSING", "图片不存在");
        }

        Resource resource = new FileSystemResource(path);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentDisposition(ContentDisposition.inline()
            .filename(galleryImage.getOriginalFilename(), StandardCharsets.UTF_8)
            .build());
        headers.setContentType(MediaType.parseMediaType(galleryImage.getContentType()));
        headers.setContentLength(galleryImage.getFileSize());

        return new ResponseEntity<>(resource, headers, HttpStatus.OK);
    }

    private GalleryImageListItemResponse toListItem(GalleryImage galleryImage) {
        return new GalleryImageListItemResponse(
            galleryImage.getId(),
            galleryImage.getOriginalFilename(),
            galleryImage.getDisplayName(),
            galleryImage.getContentType(),
            galleryImage.getFileSize(),
            galleryImage.getWidth(),
            galleryImage.getHeight(),
            downloadUrl(galleryImage),
            galleryImage.getUploadedBy(),
            galleryImage.getUploadedAt()
        );
    }

    private String downloadUrl(GalleryImage galleryImage) {
        String storageKey = galleryImage.getStorageKey();
        if (storageKey != null && storageKey.startsWith("gallery/")) {
            storageKey = storageKey.substring("gallery/".length());
        }
        return "/gallery/files/" + storageKey;
    }

    private void requireFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "FILE_REQUIRED", "图片不能为空");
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
            throw new BusinessException(HttpStatus.BAD_REQUEST, code, "图片类型不被允许");
        }
    }

    private void validateSize(long fileSize, long maxFileSizeMb, String code) {
        if (maxFileSizeMb > 0 && fileSize > maxFileSizeMb * 1024 * 1024) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, code, "图片过大");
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
