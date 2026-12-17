AMIGO SECRETO POR PAISES - 9 PERSONAS

Requisitos: Node.js 18 o superior. No requiere instalar dependencias.

1. Cambia el PIN de organizador antes de publicar:
   Linux/macOS: ADMIN_PIN=tu_pin_seguro node server.js
   Windows PowerShell: $env:ADMIN_PIN='tu_pin_seguro'; node server.js
2. Abre http://localhost:3000
3. Para que 9 personas lo usen desde distintos lugares, publica esta carpeta en un servidor Node.js con disco persistente y HTTPS (no en un hosting solo estatico).
4. Comparte la URL publica con los participantes.
5. Cada persona elige un pais unico, registra nombre y tres deseos. Al completar 9, el organizador introduce el PIN y sortea.
6. Cada persona consulta su asignacion privada en el mismo navegador usado al registrarse.

IMPORTANTE:
- El bloqueo es global porque todas las solicitudes llegan al mismo servidor.
- data.json almacena los datos. Conserva ese archivo entre reinicios y despliegues; haz copias de seguridad privadas.
- El sorteo crea un ciclo aleatorio de 9 personas: nadie se asigna a si mismo.
- Cada navegador guarda una sola credencial de consulta; si varias personas comparten dispositivo, la ultima inscripcion reemplaza la anterior en ese navegador.
- Para uso publico, utiliza HTTPS, PIN fuerte, acceso restringido y un servidor con almacenamiento persistente.
- No publiques el archivo data.json: el servidor solo expone los tres archivos publicos autorizados.
