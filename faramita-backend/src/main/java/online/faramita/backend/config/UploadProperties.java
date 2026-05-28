package online.faramita.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
@ConfigurationProperties(prefix = "app.upload")
public class UploadProperties {

    private List<String> imageAllowedExtensions = new ArrayList<>();
    private List<String> fileAllowedExtensions = new ArrayList<>();
    private long imageMaxFileSizeMb;
    private long fileMaxFileSizeMb;

    public List<String> getImageAllowedExtensions() {
        return imageAllowedExtensions;
    }

    public void setImageAllowedExtensions(List<String> imageAllowedExtensions) {
        this.imageAllowedExtensions = imageAllowedExtensions;
    }

    public List<String> getFileAllowedExtensions() {
        return fileAllowedExtensions;
    }

    public void setFileAllowedExtensions(List<String> fileAllowedExtensions) {
        this.fileAllowedExtensions = fileAllowedExtensions;
    }

    public long getImageMaxFileSizeMb() {
        return imageMaxFileSizeMb;
    }

    public void setImageMaxFileSizeMb(long imageMaxFileSizeMb) {
        this.imageMaxFileSizeMb = imageMaxFileSizeMb;
    }

    public long getFileMaxFileSizeMb() {
        return fileMaxFileSizeMb;
    }

    public void setFileMaxFileSizeMb(long fileMaxFileSizeMb) {
        this.fileMaxFileSizeMb = fileMaxFileSizeMb;
    }
}
