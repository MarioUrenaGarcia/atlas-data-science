---
id: periodograma
titulo: Periodograma
titulo_en: Periodogram
alias:
  - espectro muestral
  - periodograma de Schuster
modulo: 11
submodulo: '11.7'
orden: 4
nivel: intermedio
prerrequisitos:
  - densidad-espectral-de-potencia
  - transformada-rapida-de-fourier-fft
etiquetas:
  - análisis espectral
  - estimación
  - ciclos ocultos
  - suavizado
resumen: >
  El periodograma estima la densidad espectral con el cuadrado de la magnitud de la DFT de los datos. Detecta ciclos, pero
  es muy ruidoso y no mejora con más datos a menos que se suavice.
formula: 'I(\omega_k) = \frac{1}{n}\left|\sum_{t=1}^{n} (x_t - \bar{x})\,e^{-2\pi i \omega_k t}\right|^2,\qquad \omega_k = k/n'
visualizacion:
  componente: SpectrumViz
  parametros:
    modo: periodograma
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Para descubrir si las manchas solares tienen un ciclo, se puede calcular, para cada frecuencia, qué tan bien se ajusta una onda de esa frecuencia a los datos. El **periodograma** es justamente eso: el cuadrado de la magnitud de la DFT de la serie centrada, una medida de cuánta varianza explica cada frecuencia. Un pico pronunciado en la frecuencia de 1/11 ciclos por año revela el famoso ciclo solar de 11 años.

Tiene un defecto serio: es muy ruidoso. En cada frecuencia, su valor fluctúa alrededor de la densidad verdadera con una dispersión tan grande como la densidad misma, y esa dispersión no baja aunque se agreguen datos; solo se vuelve más fina la rejilla de frecuencias. Para obtener un estimador estable se promedia el periodograma en frecuencias vecinas, o se promedian periodogramas de tramos de la serie, a cambio de perder resolución.

## Definición

:::definicion[Periodograma]
En las frecuencias de Fourier $\omega_k = k/n$,

$$
I(\omega_k) = \frac{1}{n}\left|\sum_{t=1}^{n} (x_t - \bar{x})\,e^{-2\pi i \omega_k t}\right|^2.
$$

Para un proceso estacionario y $0 < \omega_k < 1/2$, aproximadamente

$$
\frac{2\,I(\omega_k)}{f(\omega_k)} \sim \chi^2_2,
$$

de modo que $\mathbb{E}[I(\omega_k)] \approx f(\omega_k)$ y $\operatorname{Var}[I(\omega_k)] \approx f(\omega_k)^2$. El **periodograma suavizado** promedia $2m + 1$ valores vecinos y reduce la varianza en ese factor.
:::

:::nota[Qué significa cada símbolo]
- $x_t$: datos; $\bar{x}$: media; $n$: número de datos.
- $\omega_k$: frecuencia de Fourier; $I(\omega_k)$: periodograma.
- $f(\omega_k)$: densidad espectral verdadera.
- $\chi^2_2$: ji cuadrada con 2 grados de libertad; $m$: semiancho del promedio.
:::

## Cómo usar la visualización

Se simula un AR(2) con un pico espectral y se dibujan su periodograma crudo, el suavizado con un promedio de $2m + 1$ ordenadas vecinas y la densidad verdadera, en escala logarítmica. Los controles fijan el número de datos $n$ y el semiancho $m$. Las lecturas dan la frecuencia y el periodo de la ordenada máxima y su intervalo del 95 % con dos grados de libertad.

Experimentos sugeridos: cuadruplicar $n$ y ver que el periodograma crudo sigue igual de ruidoso; aumentar $m$ y ver cómo se estabiliza a costa de aplanar el pico.

## Ejemplo

Con $n = 120$ datos mensuales, el periodograma tiene su máximo en $k = 10$.

1. Frecuencia: $10/120 = 0.0833$ ciclos por mes.
2. Periodo: $1/0.0833 = 12$ meses, un ciclo anual.
3. Intervalo del 95 % para $f$ en esa frecuencia, si $I = 50$: $\left(\frac{2 \times 50}{7.38},\ \frac{2 \times 50}{0.0506}\right) = (13.6,\ 1976)$, muy ancho por tener solo 2 grados de libertad.

:::figura[Una serie mensual de 120 datos con un ciclo anual: el máximo está en k = 10, frecuencia 0.0833 y periodo de 12 meses, y su intervalo del 95 % para la densidad es muy ancho.]{componente="SpectrumViz"}
```yaml
modo: periodograma
serie: anual
n: 120
suavizado: 0
```
:::

## Propiedades

- **Asintóticamente insesgado pero inconsistente.**
- **Valores en frecuencias de Fourier distintas** son aproximadamente independientes.
- **Suavizado.** Promediar $L$ valores da $2L$ grados de libertad.

## Errores comunes

- **Interpretar cada pico del periodograma crudo.** Muchos son fluctuaciones aleatorias.
- **No quitar la tendencia.** Llena de potencia las frecuencias bajas.
- **Olvidar la fuga espectral.** Un ciclo con frecuencia entre dos frecuencias de Fourier reparte su potencia.

:::figura[Con 1200 datos y sin suavizar, el periodograma crudo es tan irregular como con pocos datos: más datos no reducen su varianza.]{componente="SpectrumViz"}
```yaml
modo: periodograma
n: 1200
suavizado: 0
```
:::

## Conexiones

Estima la [[densidad-espectral-de-potencia]] con la [[transformada-rapida-de-fourier-fft]]; las [[ventanas-y-fuga-espectral]] reducen su sesgo y el [[espectrograma]] lo aplica en ventanas móviles.

## Formulario

:::formula[Periodograma]
$$
I(\omega_k) = \frac{1}{n}\left|\sum_{t=1}^{n} (x_t - \bar{x})\,e^{-2\pi i \omega_k t}\right|^2
$$

- $\omega_k = k/n$: frecuencias de Fourier.
:::

:::formula[Distribución aproximada]
$$
\frac{2\,I(\omega_k)}{f(\omega_k)} \sim \chi^2_2
$$

- $f$: densidad espectral verdadera.
:::
