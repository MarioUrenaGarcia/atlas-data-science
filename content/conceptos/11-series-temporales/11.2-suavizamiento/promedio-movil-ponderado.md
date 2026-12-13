---
id: promedio-movil-ponderado
titulo: Promedio móvil ponderado
titulo_en: Weighted moving average
alias:
  - media móvil ponderada
  - WMA
modulo: 11
submodulo: '11.2'
orden: 2
nivel: basico
prerrequisitos:
  - promedio-movil-simple
  - media-ponderada
etiquetas:
  - suavizamiento
  - pesos
  - ventana deslizante
  - filtros
resumen: >
  El promedio móvil ponderado da a cada valor de la ventana un peso distinto, por lo general mayor a los más recientes.
  Reacciona más rápido que el simple con la misma ventana, a cambio de suavizar menos.
formula: '\tilde{y}_t = \frac{\sum_{j=0}^{k-1} w_j\,y_{t-j}}{\sum_{j=0}^{k-1} w_j}'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: promedio-movil
    tipo: ponderado
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

En el promedio móvil simple, el dato de hace seis días pesa lo mismo que el de ayer. Para seguir la demanda de un producto que cambia rápido, parece razonable confiar más en lo reciente. El **promedio móvil ponderado** asigna pesos: por ejemplo, con una ventana de tres días, peso 3 al dato de hoy, 2 al de ayer y 1 al de anteayer, y divide entre la suma de pesos.

Con esos pesos, un cambio de nivel se refleja más rápido, porque el dato nuevo entra con más fuerza. El precio es que el ruido del dato más reciente también entra con más fuerza, así que la curva es menos suave que la del promedio simple de la misma longitud. Los pesos son una decisión: lineales decrecientes, iguales en una parte de la ventana, o cualquier esquema que refleje cuánto se confía en cada antigüedad.

## Definición

:::definicion[Promedio móvil ponderado]
Con pesos no negativos $w_0, w_1, \dots, w_{k-1}$, el **promedio móvil ponderado** es

$$
\tilde{y}_t = \frac{\sum_{j=0}^{k-1} w_j\,y_{t-j}}{\sum_{j=0}^{k-1} w_j},
$$

donde $w_0$ es el peso del valor más reciente. Con pesos lineales, $w_j = k - j$, el denominador es $k(k + 1)/2$.
:::

:::nota[Qué significa cada símbolo]
- $y_{t-j}$: valor de hace $j$ periodos.
- $w_j$: peso del valor de hace $j$ periodos.
- $k$: tamaño de la ventana.
- $\tilde{y}_t$: promedio ponderado en el momento $t$.
:::

## Cómo usar la visualización

La ventana recorre la serie y, encima de ella, las barras muestran el peso de cada posición, del dato más antiguo al más reciente; el encabezado escribe el promedio ponderado de la ventana actual con sus números. El selector cambia el esquema de pesos: iguales, lineales o con cada dato valiendo el doble que el anterior. Un interruptor agrega el promedio simple de la misma ventana para comparar, y las lecturas dan el retraso que cada esquema tendría con una tendencia lineal.

Experimentos sugeridos: tras el salto de nivel, comparar cuántos periodos tarda cada curva en alcanzar el nuevo nivel; comparar la desviación estándar de las curvas con pesos iguales y con pesos que favorecen lo reciente.

## Ejemplo

Ventas diarias: $(20, 26, 23, 35)$, ventana $k = 3$ con pesos lineales $(3, 2, 1)$.

1. En el día 3: $(3 \times 23 + 2 \times 26 + 1 \times 20)/6 = 141/6 = 23.5$.
2. En el día 4: $(3 \times 35 + 2 \times 23 + 1 \times 26)/6 = 177/6 = 29.5$.
3. El promedio simple en el día 4 sería $(26 + 23 + 35)/3 = 28$: el ponderado reacciona más al salto a 35.

:::figura[Las ventas diarias con pesos lineales 1, 2 y 3: el promedio vale 23.5 en el día 3 y 29.5 en el día 4.]{componente="TimeSeriesDecomposer"}
```yaml
modo: promedio-movil
tipo: ponderado
pesos: lineales
datos: [20, 26, 23, 35]
k: 3
```
:::

## Propiedades

- **Generaliza el simple.** Con pesos iguales se recupera el promedio móvil simple.
- **Varianza.** Para ruido blanco, la varianza del promedio es $\sigma^2 \sum_j w_j^2 / (\sum_j w_j)^2$, mínima cuando los pesos son iguales.
- **Retraso menor.** Con una tendencia lineal, el retraso es $b \sum_j j\,w_j / \sum_j w_j$, menor si los pesos favorecen lo reciente.

:::figura[Ventana de 10 días con cada dato valiendo el doble que el anterior, junto al promedio simple: tras el salto, la curva ponderada alcanza el nuevo nivel mucho antes.]{componente="TimeSeriesDecomposer"}
```yaml
modo: promedio-movil
tipo: ponderado
pesos: recientes
serie: salto
k: 10
comparar: true
```
:::

## Errores comunes

- **No normalizar los pesos.** Sin dividir entre su suma, el promedio cambia de escala.
- **Invertir el orden de los pesos.** El peso mayor debe ir al dato que se quiere favorecer.
- **Esperar más suavidad.** Para una misma ventana, cualquier esquema desigual suaviza menos que el simple.

:::figura[Con pesos iguales el promedio ponderado coincide con el simple: las dos curvas se enciman y el retraso es (k - 1)/2.]{componente="TimeSeriesDecomposer"}
```yaml
modo: promedio-movil
tipo: ponderado
pesos: iguales
serie: salto
k: 10
comparar: true
```
:::

## Conexiones

Es la [[media-ponderada]] aplicada a una ventana y generaliza el [[promedio-movil-simple]]. El [[suavizamiento-exponencial-simple]] lleva la idea al límite con pesos geométricos sobre todo el pasado, y el [[filtro-de-savitzky-golay]] elige los pesos con un polinomio local.

## Formulario

:::formula[Promedio móvil ponderado]
$$
\tilde{y}_t = \frac{\sum_{j=0}^{k-1} w_j\,y_{t-j}}{\sum_{j=0}^{k-1} w_j}
$$

- $w_j$: peso del valor de hace $j$ periodos; $k$: ventana.
:::

:::formula[Varianza para ruido blanco]
$$
\operatorname{Var}(\tilde{y}_t) = \sigma^2\,\frac{\sum_j w_j^2}{\left(\sum_j w_j\right)^2}
$$

- $\sigma^2$: varianza del ruido; $w_j$: pesos.
:::

:::formula[Retraso con tendencia lineal]
$$
y_t - \tilde{y}_t = b\,\frac{\sum_j j\,w_j}{\sum_j w_j}
$$

- $b$: pendiente; $j$: antigüedad de cada valor.
:::
