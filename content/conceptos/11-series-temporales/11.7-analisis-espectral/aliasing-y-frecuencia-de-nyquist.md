---
id: aliasing-y-frecuencia-de-nyquist
titulo: Aliasing y frecuencia de Nyquist
titulo_en: Aliasing and the Nyquist frequency
alias:
  - aliasing
  - solapamiento espectral
  - teorema de muestreo
  - frecuencia de Nyquist
modulo: 11
submodulo: '11.7'
orden: 7
nivel: intermedio
prerrequisitos:
  - transformada-de-fourier-discreta
etiquetas:
  - muestreo
  - análisis espectral
  - señales
  - frecuencias
resumen: >
  Al muestrear una señal cada Δ unidades de tiempo solo pueden distinguirse frecuencias hasta 1/(2Δ), la frecuencia de
  Nyquist. Las más altas se confunden con frecuencias bajas, un fenómeno llamado aliasing.
formula: 'f_N = \frac{1}{2\Delta},\qquad f_{\text{alias}} = |f - m/\Delta|'
visualizacion:
  componente: SpectrumViz
  parametros:
    modo: aliasing
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

En las películas, las ruedas de una carreta a veces parecen girar hacia atrás. La cámara toma 24 imágenes por segundo; si la rueda da casi una vuelta completa entre dos imágenes, cada rayo aparece ligeramente detrás de donde estaba, y el ojo interpreta un giro lento en sentido contrario. El muestreo convirtió una frecuencia alta en una baja falsa. Eso es el **aliasing**.

Con datos de series pasa lo mismo. Si la temperatura de un cuarto con un aire acondicionado que enciende cada 50 minutos se mide cada hora, el ciclo de 50 minutos aparecerá como un ciclo falso de 5 horas. La regla es simple: con una medición cada $\Delta$ unidades de tiempo, solo se pueden distinguir oscilaciones de hasta medio ciclo por intervalo, la **frecuencia de Nyquist** $1/(2\Delta)$. Todo lo que oscile más rápido se refleja hacia frecuencias menores. Por eso, antes de muestrear, se filtran las frecuencias altas.

## Definición

:::definicion[Frecuencia de Nyquist y aliasing]
Con intervalo de muestreo $\Delta$, la **frecuencia de Nyquist** es

$$
f_N = \frac{1}{2\Delta}.
$$

Las senoidales de frecuencias $f$ y $f + m/\Delta$, con $m$ entero, producen exactamente las mismas muestras. Una frecuencia $f > f_N$ aparece como su alias

$$
f_{\text{alias}} = \left|f - m/\Delta\right|, \qquad m = \operatorname{redondeo}(f\Delta),
$$

que cae en $[0, f_N]$. El teorema de muestreo de Shannon dice que una señal sin componentes por encima de $f_N$ se reconstruye exactamente de sus muestras.
:::

:::nota[Qué significa cada símbolo]
- $\Delta$: tiempo entre mediciones; $1/\Delta$: frecuencia de muestreo.
- $f_N$: frecuencia de Nyquist; $f$: frecuencia verdadera.
- $m$: entero más cercano a $f\Delta$; $f_{\text{alias}}$: frecuencia aparente.
:::

## Cómo usar la visualización

Una senoidal continua (gris) se muestrea en puntos; los controles fijan su frecuencia y la frecuencia de muestreo. En tres pasos aparecen la señal, las muestras y la senoidal de menor frecuencia que pasa por las mismas muestras, la que vería cualquier análisis de los datos. Las lecturas dan la frecuencia de Nyquist, la frecuencia y el periodo aparentes y si hay aliasing.

Experimentos sugeridos: subir la frecuencia de la señal más allá de Nyquist y ver cómo la aparente regresa hacia cero; poner la señal exactamente en la frecuencia de muestreo y ver que las muestras son constantes.

## Ejemplo

Ciclo del aire acondicionado cada 50 minutos ($f = 1.2$ ciclos por hora), medido cada hora ($\Delta = 1$ h).

1. Nyquist: $f_N = 0.5$ ciclos por hora; $1.2 > 0.5$, habrá aliasing.
2. $m = \operatorname{redondeo}(1.2) = 1$; $f_{\text{alias}} = |1.2 - 1| = 0.2$ ciclos por hora.
3. Aparece un ciclo falso de periodo $1/0.2 = 5$ horas.

:::figura[El aire acondicionado del ejemplo, 1.2 ciclos por hora medido cada hora: Nyquist 0.5, frecuencia aparente 0.2 y un ciclo falso de 5 horas.]{componente="SpectrumViz"}
```yaml
modo: aliasing
frecuencia: 1.2
muestreo: 1
```
:::

## Propiedades

- **Espectro plegado.** Con muestreo discreto, el espectro se dobla alrededor de $f_N$.
- **Irreversible.** Una vez muestreada, una frecuencia con alias no se distingue de la verdadera.
- **Prevención.** Filtrar o promediar antes de muestrear elimina las frecuencias que superan $f_N$.

:::figura[Con la señal en la frecuencia de muestreo, 1 ciclo por hora medido cada hora, todas las muestras valen lo mismo.]{componente="SpectrumViz"}
```yaml
modo: aliasing
frecuencia: 1
muestreo: 1
```
:::

## Errores comunes

- **Muestrear justo al doble de la frecuencia de interés.** En el límite, la amplitud observada depende de la fase.
- **Interpretar un ciclo raro sin considerar aliasing.** Puede ser un ciclo rápido mal muestreado.
- **Submuestrear sin promediar.** Tomar uno de cada diez datos produce aliasing; promediar grupos lo reduce.

## Conexiones

Limita el rango de la [[transformada-de-fourier-discreta]] y del [[periodograma]]; los [[filtros-pasa-bajas-pasa-altas-y-pasa-banda]] lo previenen y el [[espectrograma]] también lo sufre.

## Formulario

:::formula[Frecuencia de Nyquist]
$$
f_N = \frac{1}{2\Delta}
$$

- $\Delta$: intervalo de muestreo.
:::

:::formula[Frecuencia aparente]
$$
f_{\text{alias}} = |f - m/\Delta|, \qquad m = \operatorname{redondeo}(f\Delta)
$$

- $f$: frecuencia verdadera.
:::
