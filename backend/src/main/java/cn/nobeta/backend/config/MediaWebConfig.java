package cn.nobeta.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class MediaWebConfig implements WebMvcConfigurer {

    private final StorageProperties storageProperties;

    public MediaWebConfig(StorageProperties storageProperties) {
        this.storageProperties = storageProperties;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String rootPath = storageProperties.getRootPath();
        if (rootPath == null || rootPath.isBlank()) {
            return;
        }

        Path sharedRoot = Paths.get(rootPath).toAbsolutePath().normalize();
        Path legacyGalleryRoot = sharedRoot.resolve("gallery");
        registry.addResourceHandler("/i/**")
            .addResourceLocations(sharedRoot.toUri().toString(), legacyGalleryRoot.toUri().toString());

        Path legacyFilesRoot = sharedRoot.resolve("files");
        registry.addResourceHandler("/f/**")
            .addResourceLocations(sharedRoot.toUri().toString(), legacyFilesRoot.toUri().toString());
    }
}
