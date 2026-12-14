---
id: espectrograma
titulo: Espectrograma
titulo_en: Spectrogram
alias:
  - transformada de Fourier de tiempo corto
  - STFT
modulo: 11
submodulo: '11.7'
orden: 11
nivel: intermedio
prerrequisitos:
  - ventanas-y-fuga-espectral
etiquetas:
  - análisis tiempo-frecuencia
  - señales
  - ventanas móviles
  - audio
resumen: >
  El espectrograma calcula el periodograma en ventanas cortas que se deslizan por la señal. Muestra cómo cambia el contenido
  de frecuencias en el tiempo, con un ancho de ventana fijo que limita la resolución.
formula: 'S(m, \omega) = \left|\sum_{t} x_t\,w_{t - mR}\,e^{-2\pi i\omega t}\right|^2'
visualizacion:
  componente: SpectrumViz
  parametros:
    modo: espectrograma
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

El canto de un ave sube de tono en un segundo. Su espectro global mostraría todas las frecuencias por las que pasa, mezcladas, sin decir en qué orden. El **espectrograma** corta la grabación en ventanas cortas, por ejemplo de 20 milisegundos, calcula el espectro de cada una y las acomoda una junto a otra. El resultado es una imagen: el tiempo en el eje horizontal, la frecuencia en el vertical y el color indicando la intensidad. El canto aparece como una línea que sube.

El ancho de la ventana impone un compromiso. Una ventana corta ubica bien los cambios en el tiempo pero distingue mal frecuencias cercanas; una ventana larga distingue bien las frecuencias pero borra los cambios rápidos. No es posible tener ambas cosas a la vez: el producto de las dos resoluciones tiene un límite inferior.

## Definición

:::definicion[Espectrograma]
Con una ventana $w$ de longitud $L$ y un salto $R$ entre ventanas,

$$
S(m, \omega) = \left|\sum_{t} x_t\,w_{t - mR}\,e^{-2\pi i\omega t}\right|^2,
$$

donde $m$ indexa las ventanas. La resolución en frecuencia es aproximadamente $1/L$ ciclos por observación y la resolución temporal, del orden de $L$ observaciones; su producto no puede hacerse arbitrariamente pequeño.
:::

:::nota[Qué significa cada símbolo]
- $x_t$: señal; $w$: ventana (por ejemplo, de Hann) de longitud $L$.
- $R$: salto entre ventanas consecutivas; $m$: índice de la ventana.
- $S(m, \omega)$: potencia en la ventana $m$ y la frecuencia $\omega$.
:::

## Cómo usar la visualización

Se analiza un segundo de audio muestreado a 8000 datos por segundo: un barrido de 200 a 3000 Hz con un pulso de 10 ms a los 0.5 s, o dos tonos de 440 y 460 Hz. Los selectores fijan la longitud $L$ de la ventana y el salto $R$; el espectrograma se construye columna por columna al reproducir. El encabezado y las lecturas dan la duración de la ventana, la resolución en frecuencia y las columnas por segundo.

Experimentos sugeridos: con ventana corta, ver el pulso nítido y la línea del barrido gruesa; con ventana larga, ver la línea fina y el pulso borroso; con los dos tonos, buscar la ventana más corta que los separa.

## Ejemplo

Audio muestreado a 8000 datos por segundo, ventana de $L = 256$ datos y salto $R = 128$.

1. Duración de la ventana: $256/8000 = 32$ ms.
2. Resolución en frecuencia: $8000/256 = 31.25$ Hz.
3. Columnas por segundo: $8000/128 = 62.5$.
4. Dos tonos de 440 y 460 Hz están a menos de una resolución de distancia y no se separan; con $L = 1024$ (resolución de 7.8 Hz) sí se separan, a costa de ventanas de 128 ms.

:::figura[Los valores del ejemplo con L = 256 y R = 128: ventana de 32 ms, resolución de 31.25 Hz y 62.5 columnas por segundo.]{componente="SpectrumViz"}
```yaml
modo: espectrograma
ventana: 256
salto: 128
```
:::

:::figura[Los tonos de 440 y 460 Hz con L = 1024: resolución de 7.81 Hz y dos líneas separadas; con L = 256 se funden en una banda.]{componente="SpectrumViz"}
```yaml
modo: espectrograma
senal: tonos
ventana: 1024
salto: 128
```
:::

## Propiedades

- **Compromiso tiempo-frecuencia** fijo para todas las frecuencias.
- **Traslape.** Saltos menores que $L$ dan imágenes más suaves.
- **Costo.** Una FFT por ventana.

## Errores comunes

- **Elegir el ancho de ventana sin considerar el compromiso.** El mismo dato puede verse muy distinto.
- **Usar ventana rectangular.** La fuga espectral ensucia la imagen.
- **Ignorar el aliasing.** Frecuencias por encima de Nyquist aparecen reflejadas.

## Conexiones

Aplica el [[periodograma]] con [[ventanas-y-fuga-espectral|ventanas]] en tramos móviles; la [[transformada-wavelet-continua]] es la alternativa con resolución adaptativa y el [[aliasing-y-frecuencia-de-nyquist]] limita su rango.

## Formulario

:::formula[Espectrograma]
$$
S(m, \omega) = \left|\sum_{t} x_t\,w_{t - mR}\,e^{-2\pi i\omega t}\right|^2
$$

- $w$: ventana; $R$: salto; $m$: índice de ventana.
:::

:::formula[Resolución en frecuencia]
$$
\Delta f \approx \frac{f_s}{L}
$$

- $f_s$: frecuencia de muestreo; $L$: longitud de la ventana.
:::
