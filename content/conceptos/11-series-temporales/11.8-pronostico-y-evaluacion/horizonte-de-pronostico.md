---
id: horizonte-de-pronostico
titulo: Horizonte de pronóstico
titulo_en: Forecast horizon
alias:
  - horizonte
  - pronóstico a h pasos
  - pronóstico multipaso
modulo: 11
submodulo: '11.8'
orden: 1
nivel: intermedio
prerrequisitos:
  - serie-temporal
etiquetas:
  - pronóstico
  - incertidumbre
  - planeación
  - multipaso
resumen: >
  El horizonte de pronóstico es cuántos periodos hacia adelante se pronostica. La incertidumbre crece con el horizonte y la
  elección depende de la decisión que el pronóstico debe apoyar.
formula: '\hat{y}_{T+h \mid T},\qquad h = 1, 2, \dots, H'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: horizonte
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Un hospital que programa turnos de enfermería necesita saber cuántos pacientes llegarán la próxima semana; el mismo hospital, al decidir si construye un ala nueva, necesita estimar la demanda dentro de diez años. Son dos pronósticos de la misma serie con **horizontes** muy distintos. El horizonte se fija por la decisión: cuánto tiempo pasa entre que se decide y que se ven las consecuencias.

Pronosticar más lejos siempre es más difícil. Para un periodo adelante, el último dato es muy informativo; para cien periodos, el pasado reciente casi no dice nada y el pronóstico tiende a la media o a la tendencia de largo plazo. Además, un buen método a corto plazo puede ser malo a largo plazo, y al revés. Por eso los métodos se evalúan en el horizonte en que se usarán.

## Definición

:::definicion[Horizonte de pronóstico]
Con datos hasta el tiempo $T$, el **pronóstico a $h$ pasos** es $\hat{y}_{T+h \mid T}$, una estimación de $y_{T+h}$ con la información disponible en $T$. El **error de pronóstico** es $e_{T+h} = y_{T+h} - \hat{y}_{T+h \mid T}$. Para pronosticar varios pasos hay dos estrategias:
- **Recursiva:** se usa el modelo de un paso y se sustituyen los valores futuros por sus pronósticos.
- **Directa:** se ajusta un modelo distinto para cada horizonte $h$.
:::

:::nota[Qué significa cada símbolo]
- $T$: último instante observado; $h$: horizonte; $H$: horizonte máximo.
- $\hat{y}_{T+h \mid T}$: pronóstico; $y_{T+h}$: valor real futuro.
- $e_{T+h}$: error de pronóstico.
:::

## Cómo usar la visualización

Se muestra una serie AR(1) con media 100 y su pronóstico desde el último dato, con una banda del 95 %. Al reproducir, el horizonte crece de uno en uno hasta 24 pasos; el encabezado calcula el pronóstico y la varianza del error del horizonte en curso. Abajo, la varianza del error crece con $h$ hasta un límite en el AR(1) y sin límite en una caminata aleatoria. Los controles fijan $\phi$ y el último dato.

Experimentos sugeridos: comparar cómo se ensanchan las dos varianzas; con $\phi = 0.95$, ver que el pronóstico tarda mucho en llegar a la media; con $\phi = 0.3$, ver que a los pocos pasos ya es casi la media.

## Ejemplo

AR(1) con media 100, $\phi = 0.7$ y $\sigma^2 = 4$. Último dato 110.

1. $h = 1$: $100 + 0.7 \times 10 = 107$; varianza del error 4.
2. $h = 3$: $100 + 0.343 \times 10 = 103.4$; varianza $4(1 + 0.49 + 0.2401) = 6.92$.
3. $h \to \infty$: pronóstico 100; varianza $4/(1 - 0.49) = 7.84$.

:::figura[El AR(1) del ejemplo con φ = 0.7 y último dato 110: pronóstico 107 a un paso con varianza 4, 103.43 a tres pasos con varianza 6.92, y varianza límite 7.84.]{componente="ForecastViz"}
```yaml
modo: horizonte
phi: 0.7
ultimo: 110
```
:::

## Propiedades

- **La incertidumbre crece con $h$**, y en modelos estacionarios se estabiliza en la varianza incondicional.
- **En series integradas** la varianza crece sin límite.
- **Recursiva frente a directa.** La recursiva acumula errores del modelo; la directa necesita más modelos.

:::figura[Con φ = 0.95 la varianza del error tarda en estabilizarse y su límite, 41.03, es mucho mayor que la del ruido.]{componente="ForecastViz"}
```yaml
modo: horizonte
phi: 0.95
ultimo: 110
```
:::

## Errores comunes

- **Evaluar solo a un paso cuando la decisión es a largo plazo.**
- **Reportar un pronóstico lejano sin intervalo.**
- **Usar información que no estará disponible en $T$** al construir los regresores.

## Conexiones

Define la tarea en una [[serie-temporal]]; sus consecuencias aparecen en los [[intervalos-de-pronostico]], las [[metricas-de-pronostico-mae-rmse-mape-smape-mase]] y la [[validacion-cruzada-temporal-con-origen-deslizante]].

## Formulario

:::formula[Error de pronóstico]
$$
e_{T+h} = y_{T+h} - \hat{y}_{T+h \mid T}
$$

- $h$: horizonte; $T$: origen.
:::

:::formula[Varianza del error en un AR(1)]
$$
\operatorname{Var}(e_{T+h}) = \sigma^2\,\frac{1 - \phi^{2h}}{1 - \phi^2}
$$

- $\phi$: coeficiente; $\sigma^2$: varianza del ruido.
:::
