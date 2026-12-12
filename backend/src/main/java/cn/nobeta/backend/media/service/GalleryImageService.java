package cn.nobeta.backend.media.service;

import cn.nobeta.backend.auth.security.AdminUserPrincipal;
import cn.nobeta.backend.common.exception.BusinessException;
import cn.nobeta.backend.common.response.CursorPageResponse;
import cn.nobeta.backend.config.UploadProperties;
import cn.nobeta.backend.media.dto.GalleryImageListItemResponse;
import cn.nobeta.backend.media.dto.GalleryImageMetadataRequest;
import cn.nobeta.backend.media.dto.GalleryImageUploadResponse;
import cn.nobeta.backend.media.mapper.GalleryImageMapper;
import cn.nobeta.backend.media.model.GalleryImage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;

@Service
public class GalleryImageService {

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

    public CursorPageResponse<GalleryImageListItemResponse> list(
        Long cursor, int requestedLimit, String q, String tag, String sort, Boolean shown
    ) {
        if (!List.of("newest", "oldest", "title").contains(sort)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "INVALID_SORT", "不支持的图片排序方式");
        }
        int limit = Math.max(1, Math.min(requestedLimit, 48));
        List<GalleryImage> rows = galleryImageMapper.findPage(
            cursor, limit + 1, filter(q), filter(tag), sort, shown
        );
        boolean hasMore = rows.size() > limit;
        List<GalleryImage> pageRows = hasMore ? rows.subList(0, limit) : rows;
        List<GalleryImageListItemResponse> items = pageRows.stream()
            .map(this::toListItem)
            .toList();
        Long nextCursor = hasMore && !pageRows.isEmpty() ? pageRows.get(pageRows.size() - 1).getId() : null;
        log.debug("Found {} gallery images, hasMore={}", items.size(), hasMore);
        return new CursorPageResponse<>(items, nextCursor, hasMore);
    }

    private static String filter(String value) {
        return StringUtils.hasText(value) ? value.strip() : null;
    }

    public GalleryImageListItemResponse publicImage(Long id) {
        GalleryImage image = galleryImageMapper.findPublicById(id);
        if (image == null || !image.isShown()) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "IMAGE_NOT_FOUND", "图片不存在");
        }
        return toListItem(image);
    }

    public List<String> tags(boolean includeHidden) {
        return galleryImageMapper.findTags(includeHidden);
    }

    public GalleryImageUploadResponse upload(
        MultipartFile multipartFile,
        Integer width,
        Integer height,
        AdminUserPrincipal principal
    ) {
        return upload(multipartFile, width, height, false, principal);
    }

    public GalleryImageUploadResponse upload(
        MultipartFile multipartFile,
        Integer width,
        Integer height,
        boolean shown,
        AdminUserPrincipal principal
    ) {
        requirePrincipal(principal);
        requireFile(multipartFile);

        String originalFilename = StringUtils.cleanPath(multipartFile.getOriginalFilename() == null ? "" : multipartFile.getOriginalFilename());
        String extension = extractExtension(originalFilename);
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
        galleryImage.setShown(shown);
        galleryImage.setWidth(width == null ? 0 : width);
        galleryImage.setHeight(height == null ? 0 : height);
        galleryImage.setStorageKey(storedObject.storageKey());
        galleryImage.setUploadedBy(principal.getId());

        galleryImageMapper.insert(galleryImage);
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
        GalleryImage galleryImage = requireById(id);
        Path path = mediaStorageService.resolve(galleryImage.getStorageKey());
        try {
            boolean deleted = Files.deleteIfExists(path);
            log.info("Image file deleted: path={}, deleted={}", path, deleted);
        } catch (IOException ex) {
            log.error("Failed to delete image file: path={}, error={}", path, ex.getMessage(), ex);
            throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR, "IMAGE_DELETE_FAILED", "图片文件删除失败");
        }
        galleryImageMapper.deleteById(id);
        log.info("Image record deleted: id={}", id);
    }

    @Transactional
    public void updateMetadata(Long id, GalleryImageMetadataRequest request) {
        String displayName = filter(request.displayName());
        if (displayName == null) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "DISPLAY_NAME_REQUIRED", "展示名不能为空");
        }
        if (displayName.length() > 255) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "DISPLAY_NAME_TOO_LONG", "展示名最多 255 个字符");
        }
        List<String> tags = request.tags() == null ? null : normalizeTags(request.tags());
        // Update the parent first so concurrent edits serialize before replacing tag rows.
        if (galleryImageMapper.updateMetadata(id, displayName, request.shown()) == 0) {
            requireById(id); // Some JDBC settings report zero for an unchanged value.
        }
        if (tags != null) {
            galleryImageMapper.deleteTags(id);
            if (!tags.isEmpty()) {
                galleryImageMapper.insertTags(id, tags);
            }
        }
    }

    private static List<String> normalizeTags(List<String> tags) {
        if (tags.size() > 32) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "TOO_MANY_TAGS", "每张图片最多 32 个标签");
        }
        var unique = new LinkedHashSet<String>();
        for (String value : tags) {
            String tag = filter(value);
            if (tag == null || tag.length() > 64) {
                throw new BusinessException(HttpStatus.BAD_REQUEST, "INVALID_TAG", "标签须为 1 至 64 个字符");
            }
            unique.add(tag);
        }
        return List.copyOf(unique);
    }

    private GalleryImageListItemResponse toListItem(GalleryImage galleryImage) {
        return new GalleryImageListItemResponse(
            galleryImage.getId(),
            galleryImage.getOriginalFilename(),
            StringUtils.hasText(galleryImage.getDisplayName()) ? galleryImage.getDisplayName() : galleryImage.getOriginalFilename(),
            galleryImage.getTags(),
            galleryImage.isShown(),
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
