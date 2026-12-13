---
id: metodo-de-holt-winters-aditivo-y-multiplicativo
titulo: Método de Holt-Winters aditivo y multiplicativo
titulo_en: Holt-Winters seasonal method
alias:
  - Holt-Winters
  - suavizamiento exponencial triple
  - Winters
modulo: 11
submodulo: '11.2'
orden: 6
nivel: intermedio
prerrequisitos:
  - metodo-de-holt
  - descomposicion-aditiva-y-multiplicativa
etiquetas:
  - suavizamiento
  - estacionalidad
  - pronóstico
  - tendencia
resumen: >
  Holt-Winters agrega al método de Holt un componente estacional que se actualiza con su propio parámetro. En la versión
  aditiva el patrón se suma al nivel; en la multiplicativa lo escala, para series cuya estacionalidad crece con el nivel.
formula: '\hat{y}_{t+h \mid t} = \ell_t + h\,b_t + s_{t+h-m(k+1)}'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: holt-winters
    forma: aditiva
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Un hotel en la costa tiene ocupación con tendencia al alza y un patrón que se repite cada año: lleno en vacaciones, vacío en septiembre. Holt-Winters lleva tres cosas a la vez: el nivel desestacionalizado, la pendiente y un índice para cada mes. Cuando llega el dato de un mes, primero se le quita el efecto que ese mes tuvo el año pasado para actualizar el nivel, después se actualiza la pendiente como en Holt, y por último se actualiza el índice de ese mes con lo que el dato tiene de más o de menos respecto al nuevo nivel.

Hay dos formas de combinar. En la **aditiva**, julio suma, por ejemplo, 300 habitaciones al nivel, sin importar cuánto crezca el hotel. En la **multiplicativa**, julio multiplica el nivel por, digamos, 1.4: si el hotel duplica su tamaño, el pico de julio también se duplica. Se elige la que deja residuos con amplitud estable. Hay un tercer parámetro, $\gamma$, que decide qué tan rápido se adaptan los índices estacionales.

## Definición

:::definicion[Holt-Winters aditivo]
Con periodo $m$ y parámetros $\alpha$, $\beta$, $\gamma$ en $[0, 1]$:

$$
\begin{aligned}
\ell_t &= \alpha\,(y_t - s_{t-m}) + (1 - \alpha)(\ell_{t-1} + b_{t-1}), \\
b_t &= \beta\,(\ell_t - \ell_{t-1}) + (1 - \beta)\,b_{t-1}, \\
s_t &= \gamma\,(y_t - \ell_t) + (1 - \gamma)\,s_{t-m}, \\
\hat{y}_{t+h \mid t} &= \ell_t + h\,b_t + s_{t+h-m(k+1)}, \quad k = \lfloor (h - 1)/m \rfloor.
\end{aligned}
$$

En la versión **multiplicativa**, las restas con $s$ se vuelven divisiones: $\ell_t = \alpha\,y_t/s_{t-m} + (1 - \alpha)(\ell_{t-1} + b_{t-1})$, $s_t = \gamma\,y_t/\ell_t + (1 - \gamma)\,s_{t-m}$ y $\hat{y}_{t+h \mid t} = (\ell_t + h\,b_t)\,s_{t+h-m(k+1)}$.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: dato; $\ell_t$: nivel; $b_t$: pendiente; $s_t$: índice estacional.
- $m$: periodo estacional; $s_{t-m}$: índice de la misma estación un ciclo antes.
- $\alpha$, $\beta$, $\gamma$: parámetros de nivel, pendiente y estacionalidad.
- $h$: horizonte; $k$: número de ciclos completos dentro del horizonte, para tomar el último índice estimado de cada estación.
:::

## Cómo usar la visualización

Se recorren ocho años de noches de hotel mensuales, un año por paso: el encabezado da el nivel, la pendiente y el índice de julio al terminar cada año, el panel izquierdo muestra los doce índices estacionales actuales y el derecho los residuos de los años ya procesados. Al final aparece el pronóstico de dos años, con intervalos en la versión aditiva. El selector cambia entre aditiva y multiplicativa, los controles ajustan $\alpha$, $\beta$ y $\gamma$ y un interruptor hace que el pico de verano crezca con el nivel.

Experimentos sugeridos: con el pico creciente, comparar los residuos de la versión aditiva y la multiplicativa; subir $\gamma$ y observar que los índices cambian mucho de un año a otro.

## Ejemplo

Hotel con datos trimestrales ($m = 4$), versión aditiva, $\alpha = 0.4$, $\beta = 0.1$, $\gamma = 0.3$. Al inicio del trimestre 9: $\ell_8 = 500$, $b_8 = 10$, y el índice del primer trimestre $s_5 = -80$. Llega $y_9 = 440$.

1. Nivel: $\ell_9 = 0.4 \times (440 + 80) + 0.6 \times 510 = 208 + 306 = 514$.
2. Pendiente: $b_9 = 0.1 \times 14 + 0.9 \times 10 = 10.4$.
3. Índice: $s_9 = 0.3 \times (440 - 514) + 0.7 \times (-80) = -22.2 - 56 = -78.2$.
4. Pronóstico del primer trimestre del año siguiente ($h = 4$): $514 + 4 \times 10.4 + (-78.2) = 477.4$.

:::figura[La versión aditiva con α = 0.4, β = 0.1 y γ = 0.3 sobre la serie con pico creciente: los índices de verano se ajustan año con año, pero los residuos de los últimos años conservan un patrón.]{componente="ForecastViz"}
```yaml
modo: holt-winters
forma: aditiva
alpha: 0.4
beta: 0.1
gamma: 0.3
```
:::

## Propiedades

- **Normalización.** Los índices aditivos deberían sumar cero en un ciclo y los multiplicativos promediar uno; con el tiempo pueden desviarse y algunas implementaciones los renormalizan.
- **Inicialización.** Los valores iniciales se toman de los primeros ciclos o se estiman junto con los parámetros.
- **Multiplicativo y logaritmo.** Una alternativa al multiplicativo es el aditivo sobre el logaritmo de la serie.

:::figura[La versión multiplicativa sobre la misma serie: los índices son cocientes alrededor de 1 y los residuos de julio bajan a unos pocos puntos porcentuales, frente a los 2 a 9 % de la versión aditiva.]{componente="ForecastViz"}
```yaml
modo: holt-winters
forma: multiplicativa
```
:::

## Errores comunes

- **Usar la versión multiplicativa con ceros o valores negativos.** Los índices dejan de tener sentido.
- **Elegir $\gamma$ alto con pocos ciclos.** Los índices persiguen el ruido de cada año.
- **Olvidar el periodo correcto.** Con datos semanales, un periodo de 52 es una aproximación.

:::figura[Con γ = 0.8, cada año los índices se acercan mucho a lo observado ese año: persiguen el ruido en lugar de estimar el patrón.]{componente="ForecastViz"}
```yaml
modo: holt-winters
forma: multiplicativa
gamma: 0.8
```
:::

## Conexiones

Une el [[metodo-de-holt]] con la estacionalidad de la [[descomposicion-aditiva-y-multiplicativa]]. Admite [[tendencia-amortiguada]] y su formulación estadística, con intervalos de pronóstico, son los [[modelos-ets-error-tendencia-estacionalidad]].

## Formulario

:::formula[Holt-Winters aditivo]
$$
\begin{aligned}
\ell_t &= \alpha\,(y_t - s_{t-m}) + (1 - \alpha)(\ell_{t-1} + b_{t-1}) \\
b_t &= \beta\,(\ell_t - \ell_{t-1}) + (1 - \beta)\,b_{t-1} \\
s_t &= \gamma\,(y_t - \ell_t) + (1 - \gamma)\,s_{t-m}
\end{aligned}
$$

- $\ell_t$, $b_t$, $s_t$: nivel, pendiente e índice; $\alpha$, $\beta$, $\gamma$: parámetros; $m$: periodo.
:::

:::formula[Pronóstico aditivo y multiplicativo]
$$
\hat{y}_{t+h \mid t} = \ell_t + h\,b_t + s_{t+h-m(k+1)} \qquad \hat{y}_{t+h \mid t} = (\ell_t + h\,b_t)\,s_{t+h-m(k+1)}
$$

- $h$: horizonte; $k = \lfloor (h - 1)/m \rfloor$.
:::
