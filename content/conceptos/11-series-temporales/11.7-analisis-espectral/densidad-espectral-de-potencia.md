---
id: densidad-espectral-de-potencia
titulo: Densidad espectral de potencia
titulo_en: Power spectral density
alias:
  - espectro
  - densidad espectral
  - espectro de potencia
modulo: 11
submodulo: '11.7'
orden: 3
nivel: intermedio
prerrequisitos:
  - autocovarianza
  - transformada-de-fourier-discreta
etiquetas:
  - análisis espectral
  - varianza por frecuencia
  - procesos estacionarios
  - ciclos
resumen: >
  La densidad espectral de un proceso estacionario reparte su varianza entre las frecuencias: dice cuánta variación aporta
  cada ritmo de oscilación. Es la transformada de Fourier de la función de autocovarianza.
formula: 'f(\omega) = \sum_{h=-\infty}^{\infty} \gamma(h)\,e^{-2\pi i \omega h},\qquad -\tfrac{1}{2} \le \omega \le \tfrac{1}{2}'
visualizacion:
  componente: SpectrumViz
  parametros:
    modo: densidad-espectral
referencias:
  - clave: shumway-stoffer
  - clave: brockwell-davis
publicado: true
---

## Intuición

La varianza de la temperatura diaria de una ciudad tiene varios orígenes: el ciclo anual, los frentes que pasan cada pocos días y las variaciones de un día para otro. La **densidad espectral** reparte la varianza total entre esos ritmos. Un pico alto en la frecuencia de un ciclo por año dice que buena parte de la variación es estacional; un espectro plano dice que no hay ritmos preferidos, como en el ruido blanco.

Es otra forma de describir la misma información que la autocovarianza. Una serie con autocorrelación positiva fuerte, que cambia despacio, concentra su espectro en frecuencias bajas; una que alterna de signo, en frecuencias altas. Lo que la ACF muestra como un patrón de rezagos, el espectro lo muestra como picos y pendientes en frecuencia.

## Definición

:::definicion[Densidad espectral]
Para un proceso estacionario con autocovarianza absolutamente sumable,

$$
f(\omega) = \sum_{h=-\infty}^{\infty} \gamma(h)\,e^{-2\pi i \omega h}, \qquad -\tfrac{1}{2} \le \omega \le \tfrac{1}{2},
$$

y recíprocamente $\gamma(h) = \int_{-1/2}^{1/2} f(\omega)\,e^{2\pi i \omega h}\,d\omega$. En particular, $\operatorname{Var}(x_t) = \gamma(0) = \int_{-1/2}^{1/2} f(\omega)\,d\omega$. Para un ARMA,

$$
f(\omega) = \sigma^2\,\frac{|\theta(e^{-2\pi i\omega})|^2}{|\phi(e^{-2\pi i\omega})|^2}.
$$
:::

:::nota[Qué significa cada símbolo]
- $\omega$: frecuencia en ciclos por observación; $1/2$ es la máxima observable.
- $\gamma(h)$: autocovarianza en el rezago $h$.
- $f(\omega)$: densidad espectral, no negativa y simétrica.
- $\phi$, $\theta$: polinomios AR y MA; $\sigma^2$: varianza del ruido.
:::

## Cómo usar la visualización

Los controles fijan los coeficientes de un AR(2). En tres pasos se ven la serie simulada, su ACF muestral y teórica y su densidad espectral teórica. Cuando las raíces son reales y positivas, la densidad se concentra en frecuencias bajas; cuando son complejas, aparece un pico en la frecuencia del ciclo, que también se nota como una ACF senoidal. Las lecturas dan $f(0)$, $f(0.5)$ y la frecuencia y el periodo del máximo.

Experimentos sugeridos: con $\phi_1 = 0.9$ y $\phi_2 = 0$, ver el espectro concentrado en frecuencias bajas; con $\phi_1 = -0.9$, en las altas; con raíces complejas, comparar el periodo del pico con el de la ACF.

## Ejemplo

AR(1) con $\phi = 0.6$ y $\sigma^2 = 1$: $f(\omega) = 1/|1 - 0.6e^{-2\pi i\omega}|^2 = 1/(1.36 - 1.2\cos 2\pi\omega)$.

1. En $\omega = 0$: $1/(1.36 - 1.2) = 6.25$.
2. En $\omega = 0.5$: $1/(1.36 + 1.2) = 0.39$.
3. La serie, persistente, concentra su varianza en frecuencias bajas: 16 veces más densidad en $\omega = 0$ que en $\omega = 0.5$.

:::figura[El AR(1) del ejemplo con φ = 0.6: densidad 6.25 en la frecuencia 0 y 0.39 en 0.5, dieciséis veces menos.]{componente="SpectrumViz"}
```yaml
modo: densidad-espectral
ar: [0.6, 0]
```
:::

## Propiedades

- **No negativa y simétrica**: $f(\omega) = f(-\omega)$.
- **Ruido blanco**: $f(\omega) = \sigma^2$ constante.
- **Filtros lineales**: si $y_t = \sum_j a_j x_{t-j}$, entonces $f_y(\omega) = |A(\omega)|^2 f_x(\omega)$.

:::figura[Con φ₁ = -0.9 la serie alterna de signo y su densidad se concentra en las frecuencias altas, cerca de 0.5.]{componente="SpectrumViz"}
```yaml
modo: densidad-espectral
ar: [-0.9, 0]
```
:::

## Errores comunes

- **Confundir la densidad espectral con el periodograma.** El periodograma es un estimador ruidoso.
- **Mezclar unidades de frecuencia.** Ciclos por observación, radianes o hertz cambian la escala.
- **Interpretar picos de una serie con tendencia.** La tendencia domina las frecuencias bajas.

## Conexiones

Es la transformada de la [[autocovarianza]] según el [[teorema-de-wiener-khinchin]]; se estima con el [[periodograma]] y se calcula con la [[transformada-de-fourier-discreta]]. Los filtros la moldean, como en los [[filtros-pasa-bajas-pasa-altas-y-pasa-banda]].

## Formulario

:::formula[Densidad espectral]
$$
f(\omega) = \sum_{h=-\infty}^{\infty} \gamma(h)\,e^{-2\pi i \omega h}
$$

- $\gamma(h)$: autocovarianza; $\omega$: frecuencia.
:::

:::formula[Varianza como área]
$$
\gamma(0) = \int_{-1/2}^{1/2} f(\omega)\,d\omega
$$

- La varianza total es el área bajo el espectro.
:::

:::formula[Espectro de un ARMA]
$$
f(\omega) = \sigma^2\,\frac{|\theta(e^{-2\pi i\omega})|^2}{|\phi(e^{-2\pi i\omega})|^2}
$$

- $\phi$, $\theta$: polinomios AR y MA; $\sigma^2$: varianza del ruido.
:::
