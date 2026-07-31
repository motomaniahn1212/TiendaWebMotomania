# Activar MotoBot IA

La interfaz del asistente ya está instalada. Para que responda con inteligencia artificial hace falta una clave privada de OpenAI.

1. Creá tu clave en <https://platform.openai.com/api-keys>.
2. Abrí el archivo `.env` que ya está en esta carpeta.
3. Colocá la clave después de `OPENAI_API_KEY=` y guardá el archivo.
4. Hacé doble clic en `INICIAR-MOTOMANIA.bat` o abrí una terminal en esta carpeta y ejecutá:

   ```powershell
   node server.js
   ```

5. Abrí `http://localhost:8765`. En el celular, usá la dirección de red que aparece en la terminal.

No compartás la clave por chat, WhatsApp ni dentro del código visible de la página.
