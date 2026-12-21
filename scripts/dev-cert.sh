#!/usr/bin/env bash
# Certificado HTTPS para testar o app (e o Web Bluetooth) no celular, na rede local. Uso: bash scripts/dev-cert.sh 192.168.15.7
# Cria uma CA própria, restrita (nameConstraints) a este IP, 127.0.0.1 e localhost: mesmo se vazar, não serve para outros sites.
# Instale .cert/cubing-dev-ca.crt no celular como "certificado de CA". Tudo fica em .cert/, fora do Git.
set -euo pipefail
IP="${1:?informe o IP desta máquina na rede, ex.: bash scripts/dev-cert.sh 192.168.15.7}"
cd "$(dirname "$0")/.."; mkdir -p .cert; cd .cert
export MSYS_NO_PATHCONV=1
openssl req -x509 -newkey rsa:2048 -nodes -days 397 -keyout cubing-dev-ca.key -out cubing-dev-ca.crt -subj "/CN=CUBING dev CA ($IP)" \
  -addext "basicConstraints=critical,CA:TRUE,pathlen:0" -addext "keyUsage=critical,keyCertSign,cRLSign" \
  -addext "nameConstraints=critical,permitted;IP:$IP/255.255.255.255,permitted;IP:127.0.0.1/255.255.255.255,permitted;DNS:localhost"
openssl req -newkey rsa:2048 -nodes -keyout dev-key.pem -out dev.csr -subj "/CN=$IP"
printf "subjectAltName=IP:%s,IP:127.0.0.1,DNS:localhost\nextendedKeyUsage=serverAuth\nbasicConstraints=CA:FALSE\n" "$IP" > dev.ext
openssl x509 -req -in dev.csr -CA cubing-dev-ca.crt -CAkey cubing-dev-ca.key -CAcreateserial -days 397 -out dev-cert.pem -extfile dev.ext
rm -f dev.csr dev.ext
echo "Pronto: .cert/dev-cert.pem e .cert/dev-key.pem (Vite) e .cert/cubing-dev-ca.crt (instalar no celular)."
