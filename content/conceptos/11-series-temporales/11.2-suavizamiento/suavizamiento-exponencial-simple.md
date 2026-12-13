---
id: suavizamiento-exponencial-simple
titulo: Suavizamiento exponencial simple
titulo_en: Simple exponential smoothing
alias:
  - SES
  - promedio móvil exponencial
  - EWMA
modulo: 11
submodulo: '11.2'
orden: 4
nivel: basico
prerrequisitos:
  - promedio-movil-ponderado
  - serie-geometrica
etiquetas:
  - suavizamiento
  - pronóstico
  - pesos exponenciales
  - nivel
resumen: >
  El suavizamiento exponencial simple estima el nivel de la serie como un promedio de todo el pasado con pesos que decaen
  geométricamente. Un solo parámetro, alfa, decide cuánto pesa el dato más reciente.
formula: '\ell_t = \alpha\,y_t + (1 - \alpha)\,\ell_{t-1},\qquad \hat{y}_{t+h \mid t} = \ell_t'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: exponencial-simple
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Una tienda de abarrotes quiere pronosticar cuántos litros de leche venderá mañana. Las ventas fluctúan alrededor de un nivel que cambia despacio. El **suavizamiento exponencial simple** lleva una estimación de ese nivel y la corrige cada día con una regla muy sencilla: el nuevo nivel es una mezcla del dato de hoy y del nivel anterior, en proporción $\alpha$ y $1 - \alpha$.

Si se despliega la regla, el nivel resulta ser un promedio de todos los datos pasados con pesos que se reducen a la misma tasa: el dato de hoy pesa $\alpha$, el de ayer $\alpha(1 - \alpha)$, el de anteayer $\alpha(1 - \alpha)^2$, y así. Ningún dato se olvida del todo, pero los viejos casi no cuentan. Con $\alpha$ cercano a 1, el nivel sigue cada salto, casi como el pronóstico ingenuo; con $\alpha$ pequeño, es muy suave y lento, casi como la media de todo el pasado. El pronóstico es el mismo nivel para todos los horizontes, porque el método supone que no hay tendencia ni estacionalidad.

## Definición

:::definicion[Suavizamiento exponencial simple]
Con parámetro $0 < \alpha \le 1$ y nivel inicial $\ell_0$:

$$
\ell_t = \alpha\,y_t + (1 - \alpha)\,\ell_{t-1}, \qquad \hat{y}_{t+h \mid t} = \ell_t.
$$

Equivalentemente, $\ell_t = \sum_{j=0}^{t-1} \alpha(1 - \alpha)^j y_{t-j} + (1 - \alpha)^t \ell_0$, y en forma de corrección de error, $\ell_t = \ell_{t-1} + \alpha\,e_t$ con $e_t = y_t - \ell_{t-1}$. Los parámetros $\alpha$ y $\ell_0$ se eligen minimizando la suma de cuadrados de los errores de pronóstico a un paso.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: dato en el momento $t$.
- $\ell_t$: nivel estimado después de observar $y_t$; $\ell_0$: nivel inicial.
- $\alpha$: parámetro de suavizamiento.
- $\hat{y}_{t+h \mid t}$: pronóstico a $h$ pasos hecho en $t$.
- $e_t$: error de pronóstico a un paso.
:::

## Cómo usar la visualización

Se recorren dos meses de ventas diarias de leche: en cada paso, el encabezado escribe la actualización del nivel con sus números y la gráfica marca cómo el nivel salta hacia el dato una fracción $\alpha$ de la distancia. Abajo, las barras muestran los pesos $\alpha(1 - \alpha)^j$ de los datos pasados. Al terminar, el pronóstico plano se extiende con sus intervalos del 80 % y 95 %. Las lecturas dan la suma de cuadrados de los errores a un paso y el $\alpha$ que la minimiza.

Experimentos sugeridos: mover $\alpha$ de 0.1 a 0.9 y ver cómo las barras de pesos se concentran en los datos recientes; llevar $\alpha$ al valor de la lectura y comparar la suma de cuadrados.

## Ejemplo

Ventas de leche: $(50, 54, 48, 60)$ litros, con $\alpha = 0.3$ y $\ell_0 = 50$.

1. $\ell_1 = 0.3 \times 50 + 0.7 \times 50 = 50$.
2. $\ell_2 = 0.3 \times 54 + 0.7 \times 50 = 16.2 + 35 = 51.2$.
3. $\ell_3 = 0.3 \times 48 + 0.7 \times 51.2 = 14.4 + 35.84 = 50.24$.
4. $\ell_4 = 0.3 \times 60 + 0.7 \times 50.24 = 18 + 35.17 = 53.17$.
5. Pronóstico para los días 5, 6, 7: 53.17 litros.

:::figura[Las ventas de leche con α = 0.3 y nivel inicial 50: el nivel pasa por 50, 51.2, 50.24 y 53.17, el pronóstico de los días siguientes.]{componente="ForecastViz"}
```yaml
modo: exponencial-simple
datos: [50, 54, 48, 60]
alpha: 0.3
nivelInicial: 50
```
:::

## Propiedades

- **Pesos que suman uno.** $\sum_{j \ge 0} \alpha(1 - \alpha)^j = 1$, una serie geométrica.
- **Edad media de los datos.** El promedio ponderado de la antigüedad es $(1 - \alpha)/\alpha$; con $\alpha = 0.2$ equivale a datos de 4 periodos atrás.
- **Óptimo para ARIMA(0,1,1).** Si $\nabla y_t = \varepsilon_t - \theta\,\varepsilon_{t-1}$, el pronóstico óptimo es SES con $\alpha = 1 - \theta$.

:::figura[Con α = 0.8 casi todo el peso está en los dos últimos datos: el nivel sigue cada vaivén de las ventas.]{componente="ForecastViz"}
```yaml
modo: exponencial-simple
alpha: 0.8
```
:::

## Errores comunes

- **Usarlo con tendencia.** El pronóstico plano queda siempre atrás; para eso está el [[metodo-de-holt]].
- **Elegir $\alpha$ a ojo.** Se estima minimizando los errores a un paso.
- **Ignorar el nivel inicial en series cortas.** Su peso $(1 - \alpha)^t$ tarda en desaparecer cuando $\alpha$ es pequeño.

:::figura[Con α = 0.05 los pesos se reparten entre muchos días: el nivel cambia muy despacio y tarda en seguir los cambios de las ventas.]{componente="ForecastViz"}
```yaml
modo: exponencial-simple
alpha: 0.05
```
:::

## Conexiones

Lleva al extremo el [[promedio-movil-ponderado]] con pesos de una [[serie-geometrica]]. Se extiende con el [[metodo-de-holt]] y el [[metodo-de-holt-winters-aditivo-y-multiplicativo]], y se formaliza en los [[modelos-ets-error-tendencia-estacionalidad]].

## Formulario

:::formula[Actualización del nivel]
$$
\ell_t = \alpha\,y_t + (1 - \alpha)\,\ell_{t-1}
$$

- $\ell_t$: nivel; $y_t$: dato; $\alpha$: parámetro de suavizamiento.
:::

:::formula[Pesos exponenciales]
$$
\ell_t = \sum_{j=0}^{t-1} \alpha(1 - \alpha)^j y_{t-j} + (1 - \alpha)^t \ell_0
$$

- $\alpha(1 - \alpha)^j$: peso del dato de hace $j$ periodos; $\ell_0$: nivel inicial.
:::

:::formula[Forma de corrección de error]
$$
\ell_t = \ell_{t-1} + \alpha\,(y_t - \ell_{t-1})
$$

- $y_t - \ell_{t-1}$: error del pronóstico a un paso.
:::
