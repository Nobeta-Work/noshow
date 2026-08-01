package cn.nobeta.backend.media.service;

import cn.nobeta.backend.common.exception.BusinessException;
import cn.nobeta.backend.config.StorageProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.FileAlreadyExistsException;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.UUID;

@Service
public class MediaStorageService {

    private static final Logger log = LoggerFactory.getLogger(MediaStorageService.class);
    private static final DateTimeFormatter DATE_PATH_FORMAT = DateTimeFormatter.ofPattern("yyyy/MM/dd", Locale.ROOT);
    private static final int STORAGE_ID_LENGTH = 6;
    private static final int MAX_CREATE_ATTEMPTS = 10;

    private final Path rootPath;

    public MediaStorageService(StorageProperties storageProperties) {
        if (storageProperties.getRootPath() == null || storageProperties.getRootPath().isBlank()) {
            throw new IllegalStateException("app.storage.root-path is required");
        }
        this.rootPath = Paths.get(storageProperties.getRootPath()).toAbsolutePath().normalize();
        log.info("Media storage root path: {}", this.rootPath);
    }

    public StoredObject save(MultipartFile file, String extension) {
        String normalizedExtension = normalizeExtension(extension);
        String datePath = LocalDate.now().format(DATE_PATH_FORMAT);

        for (int attempt = 1; attempt <= MAX_CREATE_ATTEMPTS; attempt++) {
            String fileName = UUID.randomUUID().toString().replace("-", "").substring(0, STORAGE_ID_LENGTH)
                + normalizedExtension;
            String storageKey = datePath + "/" + fileName;
            Path targetPath = resolve(storageKey);

            log.debug("Saving file: storageKey={}, targetPath={}, attempt={}", storageKey, targetPath, attempt);
            try {
                Files.createDirectories(targetPath.getParent());
                try (InputStream inputStream = file.getInputStream()) {
                    Files.copy(inputStream, targetPath);
                }
                log.debug("File saved: storageKey={}, size={}", storageKey, file.getSize());
                return new StoredObject(storageKey, targetPath, file.getSize());
            } catch (FileAlreadyExistsException ex) {
                log.warn("Storage key collision, retrying: storageKey={}, attempt={}", storageKey, attempt);
            } catch (IOException ex) {
                log.error("Failed to save file: storageKey={}, error={}", storageKey, ex.getMessage(), ex);
                throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR, "STORAGE_WRITE_FAILED", "文件保存失败");
            }
        }

        throw new BusinessException(
            HttpStatus.INTERNAL_SERVER_ERROR,
            "STORAGE_KEY_EXHAUSTED",
            "无法生成唯一的文件存储键"
        );
    }

    public Path resolve(String storageKey) {
        Path resolved = rootPath.resolve(storageKey).normalize();
        if (!resolved.startsWith(rootPath)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "INVALID_STORAGE_KEY", "无效的存储路径");
        }
        return resolved;
    }

    private String normalizeExtension(String extension) {
        if (extension == null || extension.isBlank()) {
            return "";
        }
        String normalized = extension.trim();
        return normalized.startsWith(".") ? normalized : "." + normalized;
    }

    public record StoredObject(String storageKey, Path path, long fileSize) {
    }
}
