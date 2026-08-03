package cn.nobeta.backend.media.service;

import cn.nobeta.backend.auth.security.AdminUserPrincipal;
import cn.nobeta.backend.common.exception.BusinessException;
import cn.nobeta.backend.common.response.CursorPageResponse;
import cn.nobeta.backend.config.UploadProperties;
import cn.nobeta.backend.media.dto.GalleryImageListItemResponse;
import cn.nobeta.backend.media.dto.GalleryImageUploadResponse;
import cn.nobeta.backend.media.mapper.GalleryImageMapper;
import cn.nobeta.backend.media.model.GalleryImage;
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
public class GalleryImageService {

    private static final Logger log = LoggerFactory.getLogger(GalleryImageService.class);

    private static final Logger log = LoggerFactory.getLogger(GalleryImageService.class);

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

    public CursorPageResponse<GalleryImageListItemResponse> list(Long cursor, int requestedLimit) {
        int limit = Math.max(1, Math.min(requestedLimit, 48));
        List<GalleryImage> rows = galleryImageMapper.findPage(cursor, limit + 1);
        boolean hasMore = rows.size() > limit;
        List<GalleryImage> pageRows = hasMore ? rows.subList(0, limit) : rows;
        List<GalleryImageListItemResponse> items = pageRows.stream()
            .map(this::toListItem)
            .toList();
        Long nextCursor = hasMore && !pageRows.isEmpty() ? pageRows.get(pageRows.size() - 1).getId() : null;
        log.debug("Found {} gallery images, hasMore={}", items.size(), hasMore);
        return new CursorPageResponse<>(items, nextCursor, hasMore);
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
        log.info("Uploading image: originalFilename={}, extension={}, size={}, contentType={}, uploadedBy={}",
            originalFilename, extension, multipartFile.getSize(), multipartFile.getContentType(), principal.getId());

        log.info("Uploading image: originalFilename={}, extension={}, size={}, contentType={}, uploadedBy={}",
            originalFilename, extension, multipartFile.getSize(), multipartFile.getContentType(), principal.getId());

        validateExtension(extension, uploadProperties.getImageAllowedExtensions(), "IMAGE_EXTENSION_NOT_ALLOWED");
        validateSize(multipartFile.getSize(), uploadProperties.getImageMaxFileSizeMb(), "IMAGE_TOO_LARGE");

        MediaStorageService.StoredObject storedObject = mediaStorageService.save(multipartFile, extension);
        log.info("Image saved to disk: storageKey={}, path={}", storedObject.storageKey(), storedObject.path());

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
        log.info("Image record inserted: id={}, storageKey={}", galleryImage.getId(), galleryImage.getStorageKey());

        log.info("Image record inserted: id={}, storageKey={}", galleryImage.getId(), galleryImage.getStorageKey());

        return new GalleryImageUploadResponse(galleryImage.getId(), downloadUrl(galleryImage));
    }

    public GalleryImage requireById(Long id) {
        GalleryImage galleryImage = galleryImageMapper.findById(id);
        if (galleryImage == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "IMAGE_NOT_FOUND", "图片不存在");
        }
        return galleryImage;
    }

    public void deleteById(Long id) {
        log.info("Deleting image: id={}", id);
        log.info("Deleting image: id={}", id);
        GalleryImage galleryImage = requireById(id);
        Path path = mediaStorageService.resolve(galleryImage.getStorageKey());
        try {
            boolean deleted = Files.deleteIfExists(path);
            log.info("Image file deleted: path={}, deleted={}", path, deleted);
            boolean deleted = Files.deleteIfExists(path);
            log.info("Image file deleted: path={}, deleted={}", path, deleted);
        } catch (IOException ex) {
            log.error("Failed to delete image file: path={}, error={}", path, ex.getMessage(), ex);
            log.error("Failed to delete image file: path={}, error={}", path, ex.getMessage(), ex);
            throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR, "IMAGE_DELETE_FAILED", "图片文件删除失败");
        }
        galleryImageMapper.deleteById(id);
        log.info("Image record deleted: id={}", id);
        log.info("Image record deleted: id={}", id);
    }

    public void updateDisplayName(Long id, String displayName) {
        log.info("Updating image displayName: id={}, displayName={}", id, displayName);
        log.info("Updating image displayName: id={}, displayName={}", id, displayName);
        if (displayName == null || displayName.isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "DISPLAY_NAME_REQUIRED", "展示名不能为空");
        }
        requireById(id);
        galleryImageMapper.updateDisplayName(id, displayName.trim());
        log.info("Image displayName updated: id={}", id);
        log.info("Image displayName updated: id={}", id);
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
        return "/i/" + storageKey;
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
