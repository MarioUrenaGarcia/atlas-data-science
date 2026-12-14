---
id: backtesting
titulo: Backtesting
titulo_en: Backtesting
alias:
  - prueba retrospectiva
  - simulación histórica
  - prueba de cobertura del VaR
modulo: 11
submodulo: '11.8'
orden: 8
nivel: intermedio
prerrequisitos:
  - validacion-cruzada-temporal-con-origen-deslizante
etiquetas:
  - evaluación
  - simulación histórica
  - finanzas
  - estrategias
resumen: >
  El backtesting evalúa una estrategia o un modelo de pronóstico simulando cómo habría funcionado en el pasado, decisión por
  decisión, usando en cada momento solo la información disponible entonces.
formula: '\text{Kupiec: } LR = -2\log\frac{(1-p)^{n-x}p^{x}}{(1-\hat{p})^{n-x}\hat{p}^{x}} \sim \chi^2_1'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: backtesting
referencias:
  - clave: hyndman-fpp
  - clave: tsay
publicado: true
---

## Intuición

Un fondo de inversión diseña una regla: comprar cuando el precio supera su promedio de 50 días y vender cuando baja de él. Antes de arriesgar dinero, la prueba en datos de los últimos diez años: cada día aplica la regla con los precios conocidos hasta ese día, registra las operaciones y calcula la ganancia acumulada. Eso es un **backtesting**: una simulación histórica que ejecuta el procedimiento completo, incluidas las decisiones, como si se hubiera vivido en tiempo real.

Es la validación con origen deslizante llevada hasta la decisión final. Su peligro principal es el optimismo: si se prueban muchas reglas y se elige la que mejor le fue en el pasado, es casi seguro que parte de su éxito fue suerte. También se usa para validar modelos de riesgo, contando cuántas veces la pérdida real superó el valor en riesgo pronosticado.

## Definición

:::definicion[Backtesting]
Para $t = T_1, \dots, T$:
1. con la información $\mathcal{F}_{t-1}$, el modelo produce un pronóstico o una decisión;
2. se observa $y_t$ y se registra el resultado (error, ganancia, violación).

Para un VaR al nivel $1 - p$ con $x$ violaciones en $n$ días y $\hat{p} = x/n$, la **prueba de Kupiec** usa

$$
LR = -2\log\frac{(1-p)^{n-x}p^{x}}{(1-\hat{p})^{n-x}\hat{p}^{x}},
$$

que bajo la hipótesis de cobertura correcta sigue aproximadamente una $\chi^2_1$.
:::

:::nota[Qué significa cada símbolo]
- $\mathcal{F}_{t-1}$: información disponible antes del periodo $t$.
- $p$: probabilidad nominal de violación (0.01 para un VaR al 99 %).
- $x$: violaciones observadas; $n$: días evaluados; $\hat{p}$: tasa observada.
- $LR$: estadístico de razón de verosimilitudes.
:::

## Cómo usar la visualización

En la prueba de VaR, 500 días de rendimientos se comparan con un VaR normal al 99 %; al reproducir, los días avanzan por tramos, las violaciones se marcan y las lecturas dan la prueba de Kupiec. En la prueba de reglas de inversión, se prueban muchas reglas de media móvil sobre una caminata aleatoria: la mejor en los primeros 250 días se aplica a los 250 siguientes. Los controles fijan la distribución de los rendimientos y el número de reglas.

Experimentos sugeridos: con rendimientos de colas pesadas, ver cómo aumentan las violaciones del VaR normal; probar 100 reglas y comparar la ganancia de la mejor dentro y fuera de muestra.

## Ejemplo

VaR al 99 % evaluado en $n = 500$ días con $x = 11$ violaciones.

1. Esperadas: $500 \times 0.01 = 5$; $\hat{p} = 0.022$.
2. $\log$ verosimilitud nula: $489\log 0.99 + 11\log 0.01 = -4.915 - 50.657 = -55.571$.
3. Alternativa: $489\log 0.978 + 11\log 0.022 = -10.878 - 41.984 = -52.862$.
4. $LR = 2(55.571 - 52.862) = 5.42 > 3.84$: se rechaza la cobertura correcta al 5 %.

:::figura[El conteo del ejemplo, 11 violaciones en 500 días: la prueba de Kupiec da LR = 5.42 y se rechaza la cobertura correcta al 5 %.]{componente="ForecastViz"}
```yaml
modo: backtesting
violaciones: 11
```
:::

## Propiedades

- **Simula el proceso completo**, incluidos costos y reglas de decisión.
- **Sesgo de selección.** Probar muchas variantes infla el desempeño pasado.
- **Pruebas de cobertura.** Kupiec evalúa el número de violaciones; otras pruebas, su independencia.

## Errores comunes

- **Usar información futura**, como datos revisados después o precios de cierre antes del cierre.
- **Ignorar costos de transacción.**
- **Elegir la mejor de muchas estrategias y reportar su rendimiento histórico** como esperado.

:::figura[Con 100 reglas sobre una caminata aleatoria, la mejor de los primeros 250 días no conserva su ventaja en los siguientes: fue la mejor por azar.]{componente="ForecastViz"}
```yaml
modo: backtesting
prueba: estrategia
variantes: 100
```
:::

## Conexiones

Extiende la [[validacion-cruzada-temporal-con-origen-deslizante]] hasta la decisión, valida el [[valor-en-riesgo-var]] y debe evitar la [[fuga-de-informacion-temporal]].

## Formulario

:::formula[Prueba de Kupiec]
$$
LR = -2\log\frac{(1-p)^{n-x}p^{x}}{(1-\hat{p})^{n-x}\hat{p}^{x}} \sim \chi^2_1
$$

- $p$: tasa nominal; $\hat{p} = x/n$: tasa observada.
:::

:::formula[Violaciones esperadas]
$$
\mathbb{E}[x] = np
$$

- $n$: días evaluados.
:::
