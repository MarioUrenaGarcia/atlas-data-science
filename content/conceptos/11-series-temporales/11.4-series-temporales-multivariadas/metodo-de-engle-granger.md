---
id: metodo-de-engle-granger
titulo: Método de Engle-Granger
titulo_en: Engle-Granger method
alias:
  - prueba de Engle-Granger
  - método en dos etapas
modulo: 11
submodulo: '11.4'
orden: 7
nivel: avanzado
prerrequisitos:
  - cointegracion
  - prueba-de-dickey-fuller-aumentada
etiquetas:
  - cointegración
  - pruebas de hipótesis
  - raíz unitaria
  - regresión
resumen: >
  El método de Engle-Granger prueba la cointegración en dos pasos: estima la relación de largo plazo por mínimos cuadrados
  y aplica a sus residuos una prueba de raíz unitaria con valores críticos propios.
formula: 'y_t = \alpha + \beta x_t + \hat{u}_t,\qquad \Delta\hat{u}_t = \gamma\,\hat{u}_{t-1} + \cdots + e_t'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: engle-granger
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Si dos series están cointegradas, la combinación correcta de ellas es estacionaria. La idea de Engle y Granger es buscar esa combinación con la herramienta más simple, una regresión de una serie sobre la otra, y después preguntar si los residuos de esa regresión son estacionarios con una prueba de Dickey-Fuller.

Hay un detalle importante: la regresión elige el $\beta$ que hace los residuos lo más pequeños posible, y eso los hace parecer más estacionarios de lo que son. Por eso los valores críticos de la prueba sobre los residuos son más negativos que los de una prueba de Dickey-Fuller común; usar los comunes llevaría a encontrar cointegración donde no la hay. El método es sencillo pero tiene limitaciones: el resultado puede depender de qué serie se pone como dependiente, y solo encuentra una relación de cointegración.

## Definición

:::definicion[Método de Engle-Granger]
1. Estimar por mínimos cuadrados $y_t = \alpha + \beta x_t + u_t$ y obtener los residuos $\hat{u}_t$.
2. Estimar $\Delta\hat{u}_t = \gamma\,\hat{u}_{t-1} + \sum_{j=1}^{p} \delta_j \Delta\hat{u}_{t-j} + e_t$ y calcular $\tau = \hat{\gamma}/\operatorname{ee}(\hat{\gamma})$.
3. Rechazar la no cointegración si $\tau$ es menor que el valor crítico de Engle-Granger; con dos variables y constante, al 5 %, $-3.34 - 6.11/T - 6.82/T^2$ según MacKinnon.
:::

:::nota[Qué significa cada símbolo]
- $\alpha$, $\beta$: coeficientes de la relación de largo plazo; $\hat{u}_t$: residuos.
- $\gamma$: coeficiente del residuo rezagado; $\delta_j$: de las diferencias rezagadas; $p$: rezagos.
- $\tau$: estadístico de la prueba; $\operatorname{ee}$: error estándar; $T$: observaciones.
:::

## Cómo usar la visualización

Se simulan dos series, cointegradas con $y_t = 2x_t + u_t$ o caminatas independientes, según el interruptor; otro control fija $T$. La barra de pasos recorre el método: la nube de puntos con la recta de regresión, los residuos en el tiempo y el estadístico $\tau$ de Dickey-Fuller sobre ellos, comparado con el valor crítico de Dickey-Fuller y con el de Engle-Granger. En el último paso se repite la prueba en 200 pares de caminatas independientes y se cuenta cuántas veces rechaza cada valor crítico.

Experimentos sugeridos: con series independientes, cambiar la semilla y buscar casos con $\tau$ entre los dos valores críticos; comparar el porcentaje de rechazos falsos de cada valor crítico con el 5 % nominal.

## Ejemplo

Con $T = 200$ observaciones de dos caminatas independientes, la regresión da $\hat{\beta} = 0.434$ y la prueba sobre los residuos da $\tau = -3.165$.

1. Valor crítico de Engle-Granger al 5 %: $-3.336 - 6.11/200 - 6.82/200^2 = -3.367$.
2. Como $-3.165 > -3.367$, no se rechaza la ausencia de cointegración, que es lo correcto.
3. Con el valor crítico de Dickey-Fuller con constante, $-2.876$, se habría concluido, por error, que sí hay cointegración.

:::figura[Caminatas independientes con T = 200: pendiente 0.434 y τ = -3.165, entre el valor crítico de Dickey-Fuller, -2.876, y el de Engle-Granger, -3.367.]{componente="ARMAGenerator"}
```yaml
modo: engle-granger
cointegradas: false
semilla: 62
```
:::

## Propiedades

- **Superconsistencia.** $\hat{\beta}$ converge rápido si hay cointegración.
- **Valores críticos propios.** Dependen del número de variables y de los términos deterministas.
- **Una sola relación.** Con más de dos series, la prueba de Johansen es más adecuada.

:::figura[Con series cointegradas la pendiente estimada es 2.050, cerca de 2, y τ = -5.655 queda por debajo de ambos valores críticos.]{componente="ARMAGenerator"}
```yaml
modo: engle-granger
cointegradas: true
semilla: 1
```
:::

## Errores comunes

- **Usar los valores críticos de Dickey-Fuller.** Encuentra cointegración espuria.
- **Interpretar los errores estándar de la primera regresión.** Con series integradas no siguen la distribución usual.
- **Ignorar la elección de la variable dependiente.** Con muestras pequeñas el resultado puede cambiar.

## Conexiones

Prueba la [[cointegracion]] con la [[prueba-de-dickey-fuller-aumentada]] aplicada a residuos. La [[prueba-de-johansen]] la generaliza a varias relaciones, y el [[modelo-de-correccion-de-errores-vectorial-vecm]] usa los residuos como término de equilibrio.

## Formulario

:::formula[Regresión de cointegración]
$$
y_t = \alpha + \beta x_t + u_t
$$

- $u_t$: error de equilibrio; sus residuos se prueban.
:::

:::formula[Valor crítico al 5 % con dos variables]
$$
c(T) = -3.33613 - \frac{6.1101}{T} - \frac{6.823}{T^2}
$$

- $T$: observaciones de la prueba sobre los residuos.
:::
