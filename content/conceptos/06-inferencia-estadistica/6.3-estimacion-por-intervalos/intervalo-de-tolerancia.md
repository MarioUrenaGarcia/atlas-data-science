---
id: intervalo-de-tolerancia
titulo: Intervalo de tolerancia
titulo_en: Tolerance interval
alias:
  - límites de tolerancia
  - intervalo de tolerancia normal
modulo: 6
submodulo: '6.3'
orden: 11
nivel: avanzado
prerrequisitos:
  - intervalo-de-prediccion
  - intervalo-de-confianza-para-la-varianza
etiquetas:
  - inferencia
  - intervalos
  - control de calidad
  - especificaciones
resumen: >
  Es un intervalo que, con un nivel de confianza dado, contiene al menos una proporción fijada de la población.
  Tiene dos números: la proporción cubierta, por ejemplo 90 %, y la confianza, por ejemplo 95 %.
formula: 'P\Big(\int_{\bar{X} - kS}^{\bar{X} + kS} f(x)\,dx \ge P_0\Big) = 1 - \alpha'
visualizacion:
  componente: IntervalCoverage
  parametros:
    modo: prediccion
    tipo: tolerancia
    n: 10
    mu: 100
    sigma: 15
referencias:
  - clave: montgomery-doe
  - clave: degroot
publicado: true
---

## Intuición

Un fabricante de resistencias quiere publicar un rango que abarque al 90 % de su producción. Si conociera la media y la desviación del proceso, bastaría $\mu \pm 1.645\sigma$. Como solo tiene una muestra, la media y la desviación son estimaciones y el rango $\bar{x} \pm 1.645\,s$ abarcaría menos del 90 % más de la mitad de las veces (alrededor del 63 % con 10 datos). Para garantizar el 90 % con alta confianza hay que ensanchar el rango con un factor $k$ mayor que 1.645.

Así, un intervalo de tolerancia lleva dos porcentajes: la **proporción** de la población que debe contener y la **confianza** con la que se garantiza. Es la herramienta adecuada para especificaciones de productos, donde importa la población completa de piezas, no la media ni una sola pieza futura.

## Definición

:::definicion[Intervalo de tolerancia normal bilateral]
Para una muestra de $\mathcal{N}(\mu, \sigma^2)$, el intervalo $\bar{X} \pm k\,S$ es un intervalo de tolerancia con proporción $P_0$ y confianza $1 - \alpha$ si
$$
P\Big(\Phi\Big(\frac{\bar{X} + kS - \mu}{\sigma}\Big) - \Phi\Big(\frac{\bar{X} - kS - \mu}{\sigma}\Big) \ge P_0\Big) = 1 - \alpha.
$$
Una aproximación precisa del factor es la de Howe:
$$
k \approx z_{(1+P_0)/2}\sqrt{\frac{(n - 1)(1 + 1/n)}{\chi^2_{n-1,\,\alpha}}}.
$$
:::

:::nota[Qué significa cada símbolo]
- $\bar{X}$, $S$: media y desviación muestrales; $n$: tamaño.
- $k$: factor de tolerancia; $P_0$: proporción de la población que debe quedar dentro.
- $1 - \alpha$: confianza con la que se garantiza $P_0$.
- $\Phi$: función de distribución normal estándar; $z_q$: cuantil normal.
- $\chi^2_{n-1,\,\alpha}$: cuantil $\alpha$ de la ji cuadrada con $n - 1$ grados de libertad.
:::

## Cómo usar la visualización

Intervalos de tolerancia con proporción 90 % y confianza elegible, cada uno con 10 datos de una normal con media 100 y desviación 15. Un intervalo cuenta como acierto si contiene al menos el 90 % de la población; el encabezado muestra qué porcentaje contiene el último.

Experimentos sugeridos:

1. Reproducir: cerca del 95 % de los intervalos contienen al menos el 90 % de la población.
2. Bajar el nivel de confianza a 0.5: el factor $k$ baja a cerca de 1.79 y solo alrededor de la mitad de los intervalos alcanzan el 90 %.
3. Subir $n$ a 200: el factor baja a 1.798, en camino hacia 1.645, porque las estimaciones son precisas.

## Ejemplo

Tiempos de entrega con $n = 10$, $\bar{x} = 33$ y $s = 4.667$; proporción 90 % y confianza 95 %.

1. $z_{0.95} = 1.645$ y $\chi^2_{9,\,0.05} = 3.325$.
2. Factor: $k = 1.645\sqrt{9 \times 1.1/3.325} = 2.838$.
3. Intervalo: $33 \pm 2.838 \times 4.667 = (19.75,\ 46.25)$ minutos.
4. Lectura: con 95 % de confianza, al menos el 90 % de todas las entregas tarda entre 19.75 y 46.25 minutos.
5. Comparación: el intervalo de predicción al 95 %, $(21.93,\ 44.07)$, se refiere a una sola entrega.

:::figura[Entregas simuladas con media 33 y desviación 5: intervalos que deben contener el 90 % de todas las entregas.]{componente="IntervalCoverage"}
```yaml
modo: prediccion
tipo: tolerancia
n: 10
mu: 33
sigma: 5
```
:::

## Propiedades

- **Dos niveles:** al aumentar la proporción o la confianza, el factor $k$ crece.
- **Límite:** cuando $n \to \infty$, $k \to z_{(1+P_0)/2}$.
- **Unilaterales:** existen límites de tolerancia de un solo lado, útiles para resistencias mínimas o tiempos máximos.
- **No paramétricos:** basados en estadísticos de orden, sin suponer normalidad, pero requieren más datos.

:::figura[Doscientos datos: el factor de tolerancia baja a k = 1.798, todavía 9 % por encima del cuantil normal 1.645, y los intervalos casi no varían.]{componente="IntervalCoverage"}
```yaml
modo: prediccion
tipo: tolerancia
n: 200
mu: 33
sigma: 5
```
:::

## Errores comunes

- **Confundirlo con el intervalo de predicción.** El de predicción acota una observación; el de tolerancia, una proporción de la población.
- **Usar $\bar{x} \pm 1.645\,s$ como si contuviera el 90 %.** Con muestras pequeñas falla con frecuencia.
- **Aplicar el factor normal a datos que no lo son.** Las colas de la población determinan el resultado.

:::figura[Intervalo de predicción con 15 datos: cubre una observación nueva el 95 % de las veces, pero no garantiza contener una proporción fija de la población.]{componente="IntervalCoverage"}
```yaml
modo: prediccion
tipo: prediccion
n: 15
mu: 100
sigma: 15
```
:::

## Conexiones

Generaliza el [[intervalo-de-prediccion]] y usa la misma ji cuadrada que el [[intervalo-de-confianza-para-la-varianza]]. Se aplica junto a la [[distribucion-normal]] en control de calidad.

## Formulario

:::formula[Intervalo de tolerancia]
$$
\bar{X} \pm k\,S
$$

- $\bar{X}$, $S$: media y desviación muestrales; $k$: factor que depende de $n$, de la proporción $P_0$ y de la confianza $1 - \alpha$.
:::

:::formula[Definición]
$$
P\Big(\int_{\bar{X} - kS}^{\bar{X} + kS} f(x)\,dx \ge P_0\Big) = 1 - \alpha
$$

- $f(x)$: densidad de la población; la integral es la proporción de la población que queda dentro del intervalo; $P_0$: proporción exigida; $1 - \alpha$: confianza; $\bar{X}$, $S$: media y desviación muestrales; $k$: factor de tolerancia.
:::

:::formula[Factor de Howe]
$$
k \approx z_{(1+P_0)/2}\sqrt{\frac{(n - 1)(1 + 1/n)}{\chi^2_{n-1,\,\alpha}}}
$$

- $n$: tamaño de muestra; $P_0$: proporción exigida; $z_{(1+P_0)/2}$: cuantil normal; $\chi^2_{n-1,\,\alpha}$: cuantil inferior $\alpha$ de la ji cuadrada con $n - 1$ grados de libertad; $1 - \alpha$: confianza.
:::

:::formula[Proporción contenida]
$$
\Phi\Big(\frac{\bar{X} + kS - \mu}{\sigma}\Big) - \Phi\Big(\frac{\bar{X} - kS - \mu}{\sigma}\Big)
$$

- $\Phi$: distribución normal estándar; $\mu$, $\sigma$: parámetros de la población.
:::
