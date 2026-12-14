---
id: wavelets
titulo: Wavelets
titulo_en: Wavelets
alias:
  - ondículas
  - transformada wavelet discreta
  - wavelet de Haar
modulo: 11
submodulo: '11.7'
orden: 9
nivel: avanzado
prerrequisitos:
  - transformada-de-fourier-discreta
etiquetas:
  - análisis tiempo-frecuencia
  - multirresolución
  - señales
  - compresión
resumen: >
  Las wavelets son ondas cortas que se desplazan y se estiran para describir una señal a la vez en el tiempo y en la escala.
  Capturan cambios locales que la transformada de Fourier reparte por toda la serie.
formula: '\psi_{j,k}(t) = 2^{j/2}\,\psi(2^j t - k)'
visualizacion:
  componente: SpectrumViz
  parametros:
    modo: wavelets
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

La transformada de Fourier describe una señal con senoidales que duran toda la serie. Si una canción tiene un golpe de tambor en el segundo 30, Fourier lo reparte entre muchas frecuencias y no dice cuándo ocurrió. Las **wavelets** usan en cambio ondas cortas, que empiezan y terminan: una pequeña oscilación que se puede desplazar en el tiempo y estirar o comprimir. Una wavelet comprimida detecta detalles finos y rápidos en un lugar preciso; una estirada detecta variaciones lentas.

La transformada wavelet discreta descompone la señal en capas: una aproximación gruesa y una serie de detalles, cada uno el doble de fino que el anterior. Como la mayoría de los coeficientes de detalle de una señal suave son casi cero, sirven para comprimir imágenes y para quitar ruido, anulando los coeficientes pequeños.

## Definición

:::definicion[Familia wavelet discreta]
A partir de una wavelet madre $\psi$ con $\int\psi(t)\,dt = 0$, se generan

$$
\psi_{j,k}(t) = 2^{j/2}\,\psi(2^j t - k),
$$

donde $j$ fija la escala y $k$ la posición. Para wavelets ortogonales, toda señal de energía finita se escribe como $x(t) = \sum_k c_{k}\,\phi(t - k) + \sum_{j \ge 0}\sum_k d_{j,k}\,\psi_{j,k}(t)$, con $\phi$ la función de escala. La wavelet de Haar es $\psi(t) = 1$ en $[0, 1/2)$, $-1$ en $[1/2, 1)$ y 0 fuera.
:::

:::nota[Qué significa cada símbolo]
- $\psi$: wavelet madre; $\phi$: función de escala.
- $j$: nivel de escala (mayor $j$, detalle más fino); $k$: desplazamiento.
- $c_k$: coeficientes de aproximación; $d_{j,k}$: coeficientes de detalle.
:::

## Cómo usar la visualización

Una señal de 64 datos con un salto y un tramo de oscilación rápida se descompone con la wavelet de Haar: cada paso agrega un nivel, que separa la aproximación actual en una más gruesa y en coeficientes de detalle, dibujados uno debajo del otro. En el último paso se anulan los detalles menores que el umbral del control y se dibuja la reconstrucción. Las lecturas dan la energía de la señal y la de los coeficientes, cuántos detalles se anularon y el error.

Experimentos sugeridos: localizar el salto en los detalles de todos los niveles; subir el umbral y ver cuántos coeficientes se pueden anular antes de que la reconstrucción se deforme.

## Ejemplo

Haar sobre $x = (4, 6, 10, 12)$, con promedios y diferencias divididos entre $\sqrt{2}$.

1. Nivel fino: aproximaciones $(10/\sqrt{2}, 22/\sqrt{2}) = (7.07, 15.56)$; detalles $(-2/\sqrt{2}, -2/\sqrt{2}) = (-1.41, -1.41)$.
2. Nivel grueso: aproximación $(7.07 + 15.56)/\sqrt{2} = 16$; detalle $(7.07 - 15.56)/\sqrt{2} = -6$.
3. Energía: $16 + 36 + 100 + 144 = 296 = 16^2 + 6^2 + 1.41^2 + 1.41^2$; se conserva.

:::figura[Los datos del ejemplo, (4, 6, 10, 12): aproximaciones 7.07 y 15.56 y detalles -1.41 en el primer nivel; aproximación 16 y detalle -6 en el segundo; la energía 296 se conserva.]{componente="SpectrumViz"}
```yaml
modo: wavelets
datos: [4, 6, 10, 12]
umbral: 0
```
:::

## Propiedades

- **Localización** en tiempo y escala a la vez, con el compromiso que impone el principio de incertidumbre.
- **Ortogonalidad.** Las familias ortogonales conservan la energía.
- **Costo lineal.** La transformada rápida requiere del orden de $n$ operaciones.

## Errores comunes

- **Leer la escala como una frecuencia exacta.** Cada escala cubre una banda de frecuencias.
- **Ignorar los efectos de borde.** Los extremos de la serie requieren extensión.
- **Elegir la wavelet sin criterio.** Haar se adapta a saltos; otras, a señales suaves.

## Conexiones

Complementa la [[transformada-de-fourier-discreta]] con localización temporal; la [[transformada-wavelet-continua]] usa escalas continuas y el [[espectrograma]] es la alternativa con ventanas de Fourier.

## Formulario

:::formula[Familia wavelet]
$$
\psi_{j,k}(t) = 2^{j/2}\,\psi(2^j t - k)
$$

- $j$: escala; $k$: posición.
:::

:::formula[Wavelet de Haar]
$$
\psi(t) = \begin{cases} 1 & 0 \le t < 1/2 \\ -1 & 1/2 \le t < 1 \\ 0 & \text{en otro caso} \end{cases}
$$

- Detecta saltos y cambios de nivel.
:::
