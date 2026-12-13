---
id: filtro-de-hodrick-prescott
titulo: Filtro de Hodrick-Prescott
titulo_en: Hodrick-Prescott filter
alias:
  - filtro HP
  - filtro de Hodrick y Prescott
modulo: 11
submodulo: '11.2'
orden: 9
nivel: intermedio
prerrequisitos:
  - componentes-de-una-serie
  - diferenciacion
etiquetas:
  - suavizamiento
  - tendencia
  - ciclo económico
  - optimización
resumen: >
  El filtro de Hodrick-Prescott separa una serie en una tendencia suave y un ciclo, eligiendo la tendencia que mejor se
  ajusta a los datos sin curvarse demasiado. Un parámetro lambda fija el equilibrio entre ajuste y suavidad.
formula: '\min_{\tau}\ \sum_{t=1}^{n} (y_t - \tau_t)^2 + \lambda \sum_{t=2}^{n-1} (\tau_{t+1} - 2\tau_t + \tau_{t-1})^2'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: hodrick-prescott
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Los economistas quieren saber si la economía está por encima o por debajo de su tendencia de largo plazo: si el producto interno bruto de este trimestre es alto porque el país crece o porque vive un auge pasajero. El **filtro de Hodrick-Prescott** traza una curva de tendencia y llama ciclo a la diferencia.

La curva se elige resolviendo un compromiso. Por un lado, debe pasar cerca de los datos. Por otro, debe ser suave, y la suavidad se mide con las segundas diferencias, es decir, con cuánto cambia su pendiente de un periodo a otro. El parámetro $\lambda$ pesa la suavidad: con $\lambda = 0$ la tendencia es la serie misma y no hay ciclo; con $\lambda$ enorme la tendencia es una recta. Para datos trimestrales se usa por convención $\lambda = 1600$.

## Definición

:::definicion[Filtro de Hodrick-Prescott]
La tendencia $\hat{\tau}$ es la solución de

$$
\min_{\tau}\ \sum_{t=1}^{n} (y_t - \tau_t)^2 + \lambda \sum_{t=2}^{n-1} (\tau_{t+1} - 2\tau_t + \tau_{t-1})^2,
$$

que en forma matricial es $\hat{\boldsymbol\tau} = (\mathbf{I} + \lambda\,\mathbf{D}^\top \mathbf{D})^{-1} \mathbf{y}$, con $\mathbf{D}$ la matriz de segundas diferencias de tamaño $(n - 2) \times n$. El ciclo es $\hat{c}_t = y_t - \hat{\tau}_t$.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: serie; $\tau_t$: tendencia candidata; $\hat{\tau}_t$: tendencia elegida.
- $\lambda$: peso de la suavidad.
- $\tau_{t+1} - 2\tau_t + \tau_{t-1}$: segunda diferencia, el cambio de pendiente.
- $\mathbf{y}$, $\boldsymbol\tau$: vectores de la serie y de la tendencia; $\mathbf{I}$: identidad.
- $\mathbf{D}$: matriz cuyas filas son $(\dots, 1, -2, 1, \dots)$.
- $\hat{c}_t$: componente cíclico.
:::

## Cómo usar la visualización

Se muestra un índice de actividad trimestral con su tendencia y, debajo, el ciclo que queda. El control fija el exponente de $\lambda = 10^x$ entre 0 y 6; al reproducir, $\lambda$ sube en pasos de un cuarto de exponente desde 1 hasta el valor elegido y la tendencia se endurece. El encabezado muestra los dos términos del compromiso con sus números: la suma de cuadrados del ciclo y la de las segundas diferencias de la tendencia. El selector cambia la serie a una caminata aleatoria con deriva.

Experimentos sugeridos: mover $\lambda$ de 10 a $10^5$ y ver cómo la tendencia pasa de seguir cada vaivén a ser casi recta; con la caminata aleatoria, observar que el filtro también produce un ciclo aunque la serie no lo tenga.

## Ejemplo

Con tres datos $y = (1, 3, 2)$ y $\lambda = 1$, la matriz $\mathbf{D}^\top\mathbf{D}$ para una sola segunda diferencia $(1, -2, 1)$ es

$$
\begin{pmatrix} 1 & -2 & 1 \\ -2 & 4 & -2 \\ 1 & -2 & 1 \end{pmatrix}.
$$

1. Se resuelve $(\mathbf{I} + \mathbf{D}^\top\mathbf{D})\,\boldsymbol\tau = \mathbf{y}$.
2. La segunda diferencia de los datos es $1 - 6 + 2 = -3$, y la solución la reduce: $\boldsymbol\tau = \mathbf{y} - \frac{\lambda}{1 + 6\lambda}(-3)(1, -2, 1) = (1, 3, 2) + \tfrac{3}{7}(1, -2, 1) = (1.43, 2.14, 2.43)$.
3. Segunda diferencia de la tendencia: $1.43 - 4.29 + 2.43 = -0.43$, siete veces menor.
4. Ciclo: $(-0.43, 0.86, -0.43)$.

:::figura[Los tres datos 1, 3 y 2 con λ = 1: la tendencia es 1.43, 2.14 y 2.43, y el ciclo -0.43, 0.86 y -0.43.]{componente="TimeSeriesDecomposer"}
```yaml
modo: hodrick-prescott
datos: [1, 3, 2]
lambda: 1
```
:::

## Propiedades

- **Filtro lineal.** La tendencia es una combinación lineal de todos los datos.
- **Problema en los extremos.** Al final de la serie la tendencia depende mucho de los últimos datos y se revisa al llegar datos nuevos.
- **Valores de $\lambda$ por frecuencia.** Por convención, 1600 para trimestrales, 129600 o 14400 para mensuales y 100 o 6.25 para anuales.

:::figura[Con λ = 100000 la tendencia es casi una recta y todo lo demás pasa al ciclo.]{componente="TimeSeriesDecomposer"}
```yaml
modo: hodrick-prescott
lambda: 100000
```
:::

## Errores comunes

- **Tomar el ciclo como verdad económica.** Depende de $\lambda$ y puede crear ciclos espurios en series que son caminatas aleatorias.
- **Usar la tendencia del último dato para pronosticar.** Es la parte menos confiable del filtro.
- **Aplicar el mismo $\lambda$ a cualquier frecuencia.** Lo que es suave para datos anuales no lo es para mensuales.

:::figura[Una caminata aleatoria con deriva filtrada con λ = 1600: el filtro le asigna un ciclo de varios trimestres que no existe en el proceso que generó los datos.]{componente="TimeSeriesDecomposer"}
```yaml
modo: hodrick-prescott
serie: caminata
lambda: 1600
```
:::

## Conexiones

Separa tendencia y ciclo de los [[componentes-de-una-serie]] con una penalización a la segunda [[diferenciacion]]. Es un problema de mínimos cuadrados penalizado, emparentado con el [[filtro-de-savitzky-golay]] y con el suavizador del modelo de tendencia lineal local.

## Formulario

:::formula[Problema de Hodrick-Prescott]
$$
\min_{\tau}\ \sum_{t=1}^{n} (y_t - \tau_t)^2 + \lambda \sum_{t=2}^{n-1} (\tau_{t+1} - 2\tau_t + \tau_{t-1})^2
$$

- $y_t$: serie; $\tau_t$: tendencia; $\lambda$: peso de la suavidad.
:::

:::formula[Solución]
$$
\hat{\boldsymbol\tau} = (\mathbf{I} + \lambda\,\mathbf{D}^\top\mathbf{D})^{-1}\mathbf{y}
$$

- $\mathbf{D}$: matriz de segundas diferencias; $\mathbf{I}$: identidad; $\mathbf{y}$: vector de datos.
:::
