FROM golang:1.27-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY *.go ./
RUN CGO_ENABLED=0 go build -mod=readonly -trimpath -ldflags="-s -w" -o /out/noshow .

FROM alpine:3.23
COPY --from=build /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
RUN mkdir -p /data/noshow && chown 10001:10001 /data/noshow
COPY --from=build /out/noshow /usr/local/bin/noshow
ENV NOSHOW_SERVER_PORT=8080 NOSHOW_STORAGE_ROOT_PATH=/data/noshow
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/noshow"]
