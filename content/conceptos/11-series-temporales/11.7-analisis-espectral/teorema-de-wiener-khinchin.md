---
id: teorema-de-wiener-khinchin
titulo: Teorema de Wiener-Khinchin
titulo_en: Wiener-Khinchin theorem
alias:
  - teorema de Wiener-Khintchine
  - representación espectral de la autocovarianza
modulo: 11
submodulo: '11.7'
orden: 5
nivel: avanzado
prerrequisitos:
  - densidad-espectral-de-potencia
etiquetas:
  - análisis espectral
  - autocovarianza
  - procesos estacionarios
  - teoremas
resumen: >
  El teorema de Wiener-Khinchin afirma que la autocovarianza de un proceso estacionario y su densidad espectral son pares de
  Fourier: cada una determina por completo a la otra.
formula: '\gamma(h) = \int_{-1/2}^{1/2} e^{2\pi i \omega h}\,dF(\omega)'
visualizacion:
  componente: SpectrumViz
  parametros:
    modo: wiener-khinchin
referencias:
  - clave: brockwell-davis
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Hay dos maneras de describir la estructura de dependencia de una serie estacionaria. En el dominio del tiempo, la autocovarianza dice cuánto se parecen dos valores separados por $h$ periodos. En el dominio de la frecuencia, la densidad espectral dice cuánta varianza aporta cada ritmo. El **teorema de Wiener-Khinchin** dice que son la misma información vista desde dos lados: una es la transformada de Fourier de la otra.

La consecuencia práctica es grande. Una autocovarianza que decae despacio, propia de una serie que cambia lentamente, corresponde a un espectro concentrado en frecuencias bajas. Una autocovarianza que oscila con periodo 12 corresponde a un pico en la frecuencia 1/12. Y como el espectro es una distribución de varianza, no puede ser negativo, lo que impone una restricción fuerte a qué funciones pueden ser autocovarianzas.

## Definición

:::teorema[Wiener-Khinchin]
Una función $\gamma(h)$ es la autocovarianza de un proceso estacionario si y solo si existe una función de distribución espectral $F$, no decreciente y acotada en $[-1/2, 1/2]$, tal que

$$
\gamma(h) = \int_{-1/2}^{1/2} e^{2\pi i \omega h}\,dF(\omega).
$$

Si $\sum_h |\gamma(h)| < \infty$, $F$ tiene densidad $f(\omega) = \sum_h \gamma(h)\,e^{-2\pi i\omega h} \ge 0$ y $\gamma(h) = \int_{-1/2}^{1/2} f(\omega)\,e^{2\pi i\omega h}\,d\omega$.
:::

:::nota[Qué significa cada símbolo]
- $\gamma(h)$: autocovarianza en el rezago $h$.
- $F(\omega)$: distribución espectral, varianza acumulada hasta la frecuencia $\omega$.
- $f(\omega)$: densidad espectral; $\omega$: frecuencia en ciclos por observación.
:::

## Cómo usar la visualización

Dos paneles enlazados: a la izquierda la autocovarianza $\gamma(h)$ y a la derecha el espectro $f(\omega)$. El selector elige el proceso: ruido blanco, AR(1) o MA(1) con coeficiente $c$, o una secuencia propia con $\gamma(0) = 1$ y $\gamma(\pm 1) = c$. Al reproducir, el espectro se arma sumando un rezago por paso, $2\gamma(h)\cos 2\pi\omega h$. Las lecturas dicen si el espectro final es negativo en algún punto, lo que descarta la secuencia como autocovarianza.

Experimentos sugeridos: hacer más persistente un AR(1) y ver cómo el espectro se angosta hacia la frecuencia cero; con la secuencia propia y $c = 0.8$, comprobar que el espectro se vuelve negativo.

## Ejemplo

MA(1) con $\theta = 0.5$ y $\sigma^2 = 1$: $\gamma(0) = 1.25$, $\gamma(\pm 1) = 0.5$.

1. $f(\omega) = 1.25 + 0.5(e^{-2\pi i\omega} + e^{2\pi i\omega}) = 1.25 + \cos 2\pi\omega$.
2. Mínimo en $\omega = 1/2$: $0.25 \ge 0$; es válida.
3. Con $\gamma(\pm 1) = 0.8$ y $\gamma(0) = 1$: $f(1/2) = 1 - 1.6 = -0.6 < 0$. No existe proceso estacionario con esa autocovarianza; de hecho, en un MA(1) $|\rho(1)| \le 0.5$.

:::figura[El MA(1) del ejemplo con θ = 0.5: γ(0) = 1.25 y γ(1) = 0.5, espectro 1.25 + cos 2πω, con mínimo 0.25 en ω = 0.5.]{componente="SpectrumViz"}
```yaml
modo: wiener-khinchin
proceso: ma1
coeficiente: 0.5
```
:::

:::figura[La secuencia γ(0) = 1 y γ(±1) = 0.8: su espectro vale -0.6 en ω = 0.5, así que no es la autocovarianza de ningún proceso estacionario.]{componente="SpectrumViz"}
```yaml
modo: wiener-khinchin
proceso: propia
coeficiente: 0.8
```
:::

## Propiedades

- **Positividad.** Una autocovarianza válida debe tener espectro no negativo.
- **Caso discreto.** Una senoidal pura tiene $F$ con saltos en $\pm\omega_0$, sin densidad.
- **Dualidad.** Decaimiento lento en tiempo implica concentración en frecuencia, y al revés.

## Errores comunes

- **Proponer autocorrelaciones arbitrarias.** Pueden no corresponder a ningún proceso.
- **Aplicarlo a procesos no estacionarios.** El teorema requiere estacionariedad débil.
- **Confundirlo con la relación entre periodograma y autocovarianza muestral**, que es su análogo empírico.

## Conexiones

Une la [[autocovarianza]] y la [[densidad-espectral-de-potencia]]; su versión muestral relaciona el [[periodograma]] con la autocovarianza muestral, y explica el límite $|\rho(1)| \le 0.5$ del [[modelo-de-promedios-moviles-ma-q]].

## Formulario

:::formula[Representación espectral]
$$
\gamma(h) = \int_{-1/2}^{1/2} e^{2\pi i \omega h}\,dF(\omega)
$$

- $F$: distribución espectral no decreciente.
:::

:::formula[Densidad como transformada]
$$
f(\omega) = \sum_{h=-\infty}^{\infty} \gamma(h)\,e^{-2\pi i \omega h} \ge 0
$$

- Válida si la autocovarianza es absolutamente sumable.
:::
