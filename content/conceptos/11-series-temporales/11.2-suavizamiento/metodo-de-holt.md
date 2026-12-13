---
id: metodo-de-holt
titulo: Método de Holt
titulo_en: Holt's linear trend method
alias:
  - suavizamiento exponencial doble
  - Holt lineal
modulo: 11
submodulo: '11.2'
orden: 5
nivel: intermedio
prerrequisitos:
  - suavizamiento-exponencial-simple
etiquetas:
  - suavizamiento
  - tendencia
  - pronóstico
  - nivel y pendiente
resumen: >
  El método de Holt suaviza por separado el nivel y la pendiente de la serie, cada uno con su parámetro. Su pronóstico es
  una recta que parte del último nivel con la última pendiente estimada.
formula: '\ell_t = \alpha y_t + (1 - \alpha)(\ell_{t-1} + b_{t-1}),\quad b_t = \beta(\ell_t - \ell_{t-1}) + (1 - \beta)b_{t-1},\quad \hat{y}_{t+h \mid t} = \ell_t + h\,b_t'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: holt
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Las suscripciones de una plataforma de música crecen mes con mes. El suavizamiento exponencial simple pronosticaría un valor plano y se quedaría atrás todo el tiempo. Holt agrega una segunda cantidad que también se suaviza: la **pendiente**, cuánto crece la serie por periodo. En cada paso, el pronóstico previo es el nivel anterior más la pendiente anterior; al llegar el dato nuevo, se corrige el nivel como en el método simple y se corrige la pendiente mezclando el cambio de nivel recién observado con la pendiente vieja.

Hay dos perillas. $\alpha$ controla qué tan rápido se ajusta el nivel y $\beta$, qué tan rápido se ajusta la pendiente. Una $\beta$ pequeña da una pendiente estable, que no cambia por un mes atípico; una grande la hace seguir los cambios de ritmo. El pronóstico es una recta, así que funciona bien a pocos pasos, pero a horizontes largos extrapola la pendiente sin límite.

## Definición

:::definicion[Método de Holt]
Con parámetros $0 < \alpha \le 1$ y $0 \le \beta \le 1$:

$$
\begin{aligned}
\ell_t &= \alpha\,y_t + (1 - \alpha)(\ell_{t-1} + b_{t-1}), \\
b_t &= \beta\,(\ell_t - \ell_{t-1}) + (1 - \beta)\,b_{t-1}, \\
\hat{y}_{t+h \mid t} &= \ell_t + h\,b_t.
\end{aligned}
$$

Los valores iniciales $\ell_0$, $b_0$ y los parámetros se estiman minimizando los errores de pronóstico a un paso.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: dato; $\ell_t$: nivel; $b_t$: pendiente estimada en el momento $t$.
- $\alpha$: suavizamiento del nivel; $\beta$: suavizamiento de la pendiente.
- $h$: horizonte; $\hat{y}_{t+h \mid t}$: pronóstico a $h$ pasos.
:::

## Cómo usar la visualización

Se recorren cinco años de suscripciones mensuales, cuyo crecimiento se frena a la mitad. En cada paso, un círculo marca el pronóstico previo $\ell_{t-1} + b_{t-1}$, el encabezado escribe la actualización del nivel con sus números y el panel inferior va dibujando la pendiente estimada. Al final, la recta de pronóstico de dos años se extiende con sus intervalos del 80 % y 95 %. Los controles cambian $\alpha$ y $\beta$.

Experimentos sugeridos: comparar $\beta = 0.05$ y $\beta = 0.5$ y ver cuánto tarda la pendiente en bajar tras el cambio; con $\beta = 0$, ver que la pendiente queda fija en su valor inicial.

## Ejemplo

Suscripciones en miles: $(100, 108, 115)$, con $\alpha = 0.5$, $\beta = 0.4$, $\ell_0 = 92$ y $b_0 = 8$.

1. $t = 1$: $\ell_1 = 0.5 \times 100 + 0.5 \times (92 + 8) = 100$; $b_1 = 0.4 \times 8 + 0.6 \times 8 = 8$.
2. $t = 2$: $\ell_2 = 0.5 \times 108 + 0.5 \times 108 = 108$; $b_2 = 0.4 \times 8 + 0.6 \times 8 = 8$.
3. $t = 3$: $\ell_3 = 0.5 \times 115 + 0.5 \times 116 = 115.5$; $b_3 = 0.4 \times 7.5 + 0.6 \times 8 = 7.8$.
4. Pronósticos: $115.5 + 7.8 = 123.3$ a un mes y $115.5 + 3 \times 7.8 = 138.9$ a tres meses.

:::figura[Las suscripciones del ejemplo con α = 0.5, β = 0.4, nivel inicial 92 y pendiente inicial 8: nivel final 115.5, pendiente 7.8 y pronósticos de 123.3 a un mes y 138.9 a tres.]{componente="ForecastViz"}
```yaml
modo: holt
datos: [100, 108, 115]
alpha: 0.5
beta: 0.4
nivelInicial: 92
pendienteInicial: 8
```
:::

## Propiedades

- **Equivalencia ARIMA.** El pronóstico de Holt coincide con el óptimo de un ARIMA(0,2,2) para ciertas combinaciones de parámetros.
- **Recta exacta.** Si la serie es una recta y los valores iniciales son correctos, el método la sigue sin error con cualesquiera parámetros.
- **Abanico creciente.** Los intervalos de pronóstico se ensanchan más rápido que en SES, porque la pendiente también es incierta.

:::figura[Con β = 0 la pendiente queda fija en su valor inicial y el pronóstico sigue la tasa de crecimiento del primer mes, aunque el crecimiento se haya frenado.]{componente="ForecastViz"}
```yaml
modo: holt
beta: 0
```
:::

## Errores comunes

- **Extrapolar la pendiente a horizontes largos.** Una tendencia rara vez dura indefinidamente; la [[tendencia-amortiguada]] lo corrige.
- **Usar $\beta$ grande con datos ruidosos.** La pendiente oscila y los pronósticos se vuelven erráticos.
- **Aplicarlo a series estacionales.** El patrón se confunde con cambios de pendiente; para eso está el [[metodo-de-holt-winters-aditivo-y-multiplicativo]].

:::figura[Con β = 0.5 la pendiente oscila con el ruido de cada mes y la recta de pronóstico cambia mucho de un mes a otro.]{componente="ForecastViz"}
```yaml
modo: holt
beta: 0.5
```
:::

## Conexiones

Extiende el [[suavizamiento-exponencial-simple]] con una pendiente, se amortigua con la [[tendencia-amortiguada]] y se completa con estacionalidad en el [[metodo-de-holt-winters-aditivo-y-multiplicativo]]. Su versión estadística es uno de los [[modelos-ets-error-tendencia-estacionalidad]].

## Formulario

:::formula[Nivel]
$$
\ell_t = \alpha\,y_t + (1 - \alpha)(\ell_{t-1} + b_{t-1})
$$

- $\ell_t$: nivel; $b_{t-1}$: pendiente anterior; $\alpha$: parámetro de nivel.
:::

:::formula[Pendiente]
$$
b_t = \beta\,(\ell_t - \ell_{t-1}) + (1 - \beta)\,b_{t-1}
$$

- $\beta$: parámetro de la pendiente; $\ell_t - \ell_{t-1}$: cambio de nivel observado.
:::

:::formula[Pronóstico]
$$
\hat{y}_{t+h \mid t} = \ell_t + h\,b_t
$$

- $h$: horizonte.
:::
