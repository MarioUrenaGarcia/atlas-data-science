---
id: transformada-wavelet-continua
titulo: Transformada wavelet continua
titulo_en: Continuous wavelet transform
alias:
  - CWT
  - escalograma
  - wavelet de Morlet
modulo: 11
submodulo: '11.7'
orden: 10
nivel: avanzado
prerrequisitos:
  - wavelets
etiquetas:
  - análisis tiempo-frecuencia
  - escalograma
  - ciclos transitorios
  - señales
resumen: >
  La transformada wavelet continua compara la señal con una wavelet en todas las escalas y posiciones. Su escalograma muestra
  qué ciclos están presentes en cada momento, con resolución que se adapta a la escala.
formula: 'W(a, b) = \frac{1}{\sqrt{a}}\int x(t)\,\overline{\psi\left(\frac{t - b}{a}\right)}\,dt'
visualizacion:
  componente: SpectrumViz
  parametros:
    modo: wavelet-continua
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

El fenómeno de El Niño no tiene un ciclo fijo: en algunas décadas se repite cada 3 años, en otras cada 6 o 7. Un periodograma de toda la serie mostraría un pico ancho y borroso. La **transformada wavelet continua** responde una pregunta más fina: en cada año, ¿qué periodos están activos? Para ello compara la serie con una wavelet, típicamente una onda modulada por una campana (la de Morlet), en todas las escalas y en todas las posiciones.

El resultado es el **escalograma**, una imagen con el tiempo en un eje, el periodo en el otro y el color indicando la intensidad. Se ve cómo un ciclo aparece, se desplaza a otro periodo y se desvanece. A diferencia del espectrograma, la ventana se ajusta sola: es angosta en escalas cortas, para ubicar con precisión los eventos rápidos, y ancha en escalas largas, para medir bien los ciclos lentos.

## Definición

:::definicion[Transformada wavelet continua]
Para una escala $a > 0$ y una posición $b$,

$$
W(a, b) = \frac{1}{\sqrt{a}}\int_{-\infty}^{\infty} x(t)\,\overline{\psi\left(\frac{t - b}{a}\right)}\,dt.
$$

El **escalograma** es $|W(a, b)|^2$. La wavelet de Morlet es $\psi(t) = \pi^{-1/4}e^{i\omega_0 t}e^{-t^2/2}$, con $\omega_0 = 6$ como valor usual; con ella, la escala $a$ corresponde aproximadamente al periodo $2\pi a/\omega_0 \approx 1.03a$.
:::

:::nota[Qué significa cada símbolo]
- $a$: escala (estiramiento); $b$: posición en el tiempo.
- $\psi$: wavelet madre; $\overline{\psi}$: su conjugado complejo.
- $W(a, b)$: coeficiente wavelet; $|W|^2$: potencia en el escalograma.
- $\omega_0$: frecuencia central de la wavelet de Morlet.
:::

## Cómo usar la visualización

Arriba, una señal cuya frecuencia cambia en el tiempo: un ciclo que se acelera con un pulso breve y rápido, o cincuenta años de datos mensuales con un ciclo de cuatro años activo a la mitad, según el selector. Abajo, su escalograma con la wavelet de Morlet: el tiempo en el eje horizontal, el periodo en escala logarítmica en el vertical y la potencia como intensidad del color; se construye por columnas al reproducir. Las marcas verticales señalan el cono de influencia.

Experimentos sugeridos: ver cómo el ciclo que se acelera traza una curva descendente en periodo; comparar la nitidez en el tiempo del pulso en periodos pequeños con la de los ciclos lentos.

## Ejemplo

Con la wavelet de Morlet y $\omega_0 = 6$, datos mensuales de 50 años.

1. Un ciclo de 4 años (48 meses) aparece en la escala $a \approx 48/1.033 = 46.5$ meses.
2. Si el escalograma muestra potencia en esa escala solo entre 1980 y 2000, ese ciclo estuvo activo en esas dos décadas.
3. Cerca de los extremos de la serie, la wavelet se sale de los datos: los coeficientes dentro del "cono de influencia" no son confiables.

:::figura[Los datos mensuales del ejemplo: el ciclo de 48 meses aparece en la escala 46.5 y solo entre los meses 240 y 480, cuando estuvo activo.]{componente="SpectrumViz"}
```yaml
modo: wavelet-continua
senal: ciclo-intermedio
```
:::

## Propiedades

- **Redundante.** Usa muchas más escalas y posiciones que datos, lo que da imágenes suaves.
- **Resolución adaptativa** en tiempo y frecuencia.
- **Cono de influencia.** Marca la zona afectada por los bordes.

## Errores comunes

- **Interpretar potencia dentro del cono de influencia.** Está distorsionada por los bordes.
- **Comparar escalas sin normalizar.** La potencia depende de la normalización elegida.
- **Leer escala como periodo sin la conversión** propia de cada wavelet.

## Conexiones

Versión continua de las [[wavelets]]; compite con el [[espectrograma]] para el análisis tiempo-frecuencia y extiende la idea del [[periodograma]] a ciclos que cambian.

## Formulario

:::formula[Transformada wavelet continua]
$$
W(a, b) = \frac{1}{\sqrt{a}}\int x(t)\,\overline{\psi\left(\frac{t - b}{a}\right)}\,dt
$$

- $a$: escala; $b$: posición.
:::

:::formula[Wavelet de Morlet]
$$
\psi(t) = \pi^{-1/4}e^{i\omega_0 t}e^{-t^2/2}
$$

- $\omega_0$: frecuencia central, usualmente 6.
:::

:::formula[Escala y periodo con Morlet]
$$
\text{periodo} \approx \frac{2\pi a}{\omega_0}
$$

- Con $\omega_0 = 6$, periodo $\approx 1.03a$.
:::
