---
id: diagnostico-de-residuos-en-series-temporales
titulo: Diagnóstico de residuos en series temporales
titulo_en: Residual diagnostics
alias:
  - análisis de residuos
  - verificación del modelo
modulo: 11
submodulo: '11.3'
orden: 12
nivel: intermedio
prerrequisitos:
  - estimacion-de-modelos-arima
  - prueba-de-ljung-box
etiquetas:
  - diagnóstico
  - residuos
  - ruido blanco
  - validación de modelos
resumen: >
  Un modelo adecuado deja residuos que se comportan como ruido blanco: sin autocorrelación, con media cero y varianza
  constante. El diagnóstico los revisa con gráficas, correlogramas y la prueba de Ljung-Box.
formula: 'e_t = y_t - \hat{y}_{t \mid t-1}'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: residuos
    modelo: 4
    p: 1
    q: 0
    n: 150
referencias:
  - clave: hyndman-fpp
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Los residuos de un modelo de series son los errores de pronóstico a un paso: lo que el modelo no pudo anticipar con la información del pasado. Si el modelo aprovechó toda la estructura, lo que queda debería ser impredecible: ruido blanco. Cualquier patrón en los residuos es información que el modelo dejó sobre la mesa.

El diagnóstico revisa cuatro cosas. Que los residuos no estén autocorrelacionados: su correlograma debe quedar dentro de la banda y la prueba de Ljung-Box no debe rechazar. Que su media sea cero: si no, el pronóstico está sesgado. Que su varianza sea constante: si crece con el tiempo o se agrupa en rachas, los intervalos de pronóstico serán engañosos. Y que sean aproximadamente normales, lo que importa solo para que los intervalos tengan la cobertura anunciada.

## Definición

:::definicion[Residuos y diagnóstico]
Los **residuos** son los errores de pronóstico a un paso dentro de la muestra,

$$
e_t = y_t - \hat{y}_{t \mid t-1}.
$$

El modelo se considera adecuado si:
1. las autocorrelaciones de $e_t$ no son significativas, con la prueba de Ljung-Box con $h - p - q$ grados de libertad;
2. la media de $e_t$ es cercana a cero;
3. la varianza de $e_t$ es aproximadamente constante;
4. la distribución de $e_t$ es aproximadamente normal, si se usan intervalos gaussianos.
:::

:::nota[Qué significa cada símbolo]
- $y_t$: dato; $\hat{y}_{t \mid t-1}$: pronóstico de $y_t$ con datos hasta $t - 1$.
- $e_t$: residuo.
- $h$: rezagos de la prueba; $p$, $q$: órdenes del modelo.
:::

## Cómo usar la visualización

Se simula una serie del modelo del primer selector y se le ajusta un ARMA$(p, q)$ con los órdenes de los otros controles. Al reproducir, los residuos aparecen por tramos; en el último paso se completan su correlograma con la banda $\pm 1.96/\sqrt{n}$, su histograma con la normal de la misma desviación y la prueba de Ljung-Box con 10 rezagos y $p + q$ grados de libertad descontados. Las lecturas dan la media, la desviación, $r_1$ y el resultado de la prueba.

Experimentos sugeridos: con la serie ARMA(1,1) y un AR(1) ajustado, buscar barras fuera de la banda; subir $q$ a 1 y ver que desaparecen; con una serie AR(2), ajustar $p = 1$ y luego $p = 2$.

## Ejemplo

A una serie de 150 datos se le ajusta un AR(1). Sus 149 residuos tienen media 0.000, $r_1 = -0.280$ y $r_2 = 0.208$.

1. Banda: $1.96/\sqrt{149} = 0.161$. Las autocorrelaciones de los rezagos 1 y 2 salen de ella.
2. La prueba de Ljung-Box con $h = 10$ y $10 - 1 = 9$ grados de libertad da $Q = 26.90$ y valor p 0.0015: se rechaza que los residuos sean ruido blanco.
3. Se prueba un AR(2); sus residuos tienen $r_2 = 0.022$ y valor p 0.698 con 8 grados de libertad: se acepta.

:::figura[La serie del ejemplo, de un AR(2), con un AR(1) ajustado: r₁ = -0.280 y r₂ = 0.208 salen de la banda de 0.161 y Ljung-Box da Q = 26.90 con valor p 0.0015.]{componente="ARMAGenerator"}
```yaml
modo: residuos
modelo: 1
p: 1
q: 0
n: 150
semilla: 3
```
:::

:::figura[La misma serie con el AR(2) correcto: r₂ = 0.022 y valor p 0.698; los residuos se aceptan como ruido blanco.]{componente="ARMAGenerator"}
```yaml
modo: residuos
modelo: 1
p: 2
q: 0
n: 150
semilla: 3
```
:::

## Propiedades

- **Residuos a un paso.** Los residuos de un ARIMA son errores de pronóstico, no diferencias contra una curva ajustada a todos los datos.
- **Heterocedasticidad.** Si los cuadrados de los residuos están autocorrelacionados, conviene un modelo de volatilidad.
- **Normalidad.** Su falta no invalida los pronósticos puntuales, solo la cobertura de los intervalos gaussianos.

## Errores comunes

- **Usar los grados de libertad sin descontar parámetros.** La prueba de Ljung-Box queda demasiado permisiva.
- **Revisar solo la normalidad.** La autocorrelación es el problema más grave.
- **Ignorar la estructura en los cuadrados.** Residuos sin autocorrelación pueden tener volatilidad agrupada.

## Conexiones

Es el paso de diagnóstico de la [[metodologia-de-box-jenkins]] y usa la [[prueba-de-ljung-box]], el [[correlograma]] y el [[ruido-blanco]] como referencia. La varianza no constante lleva a la [[heterocedasticidad-condicional]].

## Formulario

:::formula[Residuo a un paso]
$$
e_t = y_t - \hat{y}_{t \mid t-1}
$$

- $\hat{y}_{t \mid t-1}$: pronóstico con información hasta $t - 1$.
:::

:::formula[Prueba sobre los residuos]
$$
Q = n(n + 2)\sum_{k=1}^{h} \frac{r_k^2}{n - k} \sim \chi^2_{h - p - q}
$$

- $r_k$: autocorrelaciones de los residuos; $p$, $q$: órdenes del modelo.
:::
