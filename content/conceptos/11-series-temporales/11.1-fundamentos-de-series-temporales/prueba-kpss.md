---
id: prueba-kpss
titulo: Prueba KPSS
titulo_en: KPSS test
alias:
  - Kwiatkowski-Phillips-Schmidt-Shin
  - prueba de estacionariedad KPSS
modulo: 11
submodulo: '11.1'
orden: 20
nivel: intermedio
prerrequisitos:
  - prueba-de-dickey-fuller-aumentada
etiquetas:
  - estacionariedad
  - pruebas de hipótesis
  - raíz unitaria
  - varianza de largo plazo
resumen: >
  La prueba KPSS toma como hipótesis nula que la serie es estacionaria alrededor de un nivel o de una tendencia, y la
  rechaza cuando las sumas acumuladas de los residuos se alejan demasiado de cero.
formula: '\eta = \frac{1}{T^2\,\hat{\sigma}^2_{LR}}\sum_{t=1}^{T} S_t^2,\qquad S_t = \sum_{s=1}^{t} \hat{e}_s'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: kpss
    proceso: ar1
    phi: 0.5
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

La prueba de Dickey-Fuller parte de que hay raíz unitaria y solo la descarta con evidencia fuerte. Como tiene poca potencia, a menudo no rechaza, y no queda claro si la serie es de verdad no estacionaria o si faltaron datos. La **prueba KPSS** invierte las hipótesis: parte de que la serie es estacionaria y busca evidencia de lo contrario.

Su idea es mirar las sumas acumuladas de las desviaciones respecto al nivel medio. En una serie estacionaria, las desviaciones positivas y negativas se compensan pronto y la suma acumulada se queda cerca de cero. En una caminata aleatoria, las desviaciones persisten y la suma acumulada se aleja cada vez más. El estadístico mide el tamaño típico de esas sumas, escalado por la varianza de largo plazo para no confundir autocorrelación de corto plazo con raíz unitaria. Usar las dos pruebas juntas da cuatro resultados posibles, y solo dos son concluyentes.

## Definición

:::definicion[Prueba KPSS]
Se ajusta $y_t$ sobre una constante (caso nivel) o sobre una constante y una tendencia lineal (caso tendencia) y se obtienen los residuos $\hat{e}_t$. Con las sumas parciales $S_t = \sum_{s=1}^{t} \hat{e}_s$, el estadístico es

$$
\eta = \frac{1}{T^2\,\hat{\sigma}^2_{LR}}\sum_{t=1}^{T} S_t^2,
$$

donde la varianza de largo plazo se estima con la ventana de Bartlett de $\ell$ rezagos:

$$
\hat{\sigma}^2_{LR} = \hat{\gamma}_e(0) + 2\sum_{j=1}^{\ell}\left(1 - \frac{j}{\ell + 1}\right)\hat{\gamma}_e(j).
$$

Se rechaza la estacionariedad si $\eta$ supera el valor crítico: 0.463 al 5 % en el caso nivel y 0.146 en el caso tendencia.
:::

:::nota[Qué significa cada símbolo]
- $\hat{e}_t$: residuos de la regresión sobre los términos deterministas.
- $S_t$: suma acumulada de residuos hasta $t$; $T$: número de observaciones.
- $\hat{\sigma}^2_{LR}$: varianza de largo plazo; $\hat{\gamma}_e(j)$: autocovarianza de los residuos en el rezago $j$.
- $\ell$: número de rezagos de la ventana, por ejemplo $\lfloor 4(T/100)^{1/4} \rfloor$.
- $\eta$: estadístico KPSS.
:::

## Cómo usar la visualización

Se elige un proceso y se dibuja la serie con su media; al reproducir, aparecen los residuos alrededor de la media y sus sumas parciales $S_t$, que se acumulan por tramos mientras el encabezado actualiza $\eta$ con los números del tramo. Al final, las lecturas dan $\eta$, su valor crítico al 5 % y el resultado de la prueba ADF sobre la misma serie, y la tabla de las cuatro combinaciones resalta la que corresponde. Los controles cambian el proceso, el coeficiente del AR(1) y la longitud.

Experimentos sugeridos: con ruido blanco, ver que $S_t$ oscila cerca de cero; con una caminata aleatoria, que se aleja; con un AR(1) de coeficiente 0.95, buscar semillas en que ninguna de las dos pruebas rechaza.

## Ejemplo

Para una serie de 100 observaciones se obtiene $\sum_t S_t^2 = 2500$ y $\hat{\sigma}^2_{LR} = 1.2$.

1. $\eta = \dfrac{2500}{100^2 \times 1.2} = \dfrac{2500}{12000} = 0.208$.
2. Caso nivel: $0.208 < 0.463$, no se rechaza la estacionariedad.
3. Si la prueba ADF tampoco rechazó la raíz unitaria, los datos no permiten decidir; si la rechazó, ambas apuntan a estacionariedad.

:::figura[Ruido blanco: las sumas parciales oscilan cerca de cero, η queda por debajo de 0.463 y la ADF rechaza la raíz unitaria; ambas pruebas apuntan a estacionariedad.]{componente="ARMAGenerator"}
```yaml
modo: kpss
proceso: ruido
n: 150
```
:::

## Propiedades

- **Cuatro combinaciones.** ADF rechaza y KPSS no: estacionaria. ADF no rechaza y KPSS sí: raíz unitaria. Ambas rechazan o ninguna: evidencia ambigua.
- **Sensible a $\ell$.** Pocos rezagos inflan $\eta$ ante autocorrelación fuerte y llevan a rechazar de más.
- **Detecta también cambios de nivel.** Un salto de nivel en la serie produce sumas acumuladas grandes.

:::figura[Una caminata aleatoria: las sumas parciales se alejan de cero y η = 1.18 supera el valor crítico; en esta simulación la ADF también rechaza por poco, y la tabla marca el resultado contradictorio.]{componente="ARMAGenerator"}
```yaml
modo: kpss
proceso: caminata
n: 150
```
:::

## Errores comunes

- **Interpretar sus hipótesis como las de la ADF.** En KPSS, rechazar significa evidencia contra la estacionariedad.
- **Usar el caso nivel en una serie con tendencia.** La tendencia hace que se rechace aunque la serie sea estacionaria alrededor de ella.
- **Fijar $\ell$ en cero.** Con series autocorrelacionadas la prueba rechaza casi siempre.

:::figura[Un AR(1) con φ = 0.95: estacionario, pero tan persistente que las sumas parciales se alejan de cero; η = 0.45 queda apenas debajo de 0.463, así que la conclusión depende mucho de la muestra.]{componente="ARMAGenerator"}
```yaml
modo: kpss
proceso: ar1
phi: 0.95
n: 150
```
:::

## Conexiones

Complementa la [[prueba-de-dickey-fuller-aumentada]] con las hipótesis invertidas y comparte con la [[prueba-de-phillips-perron]] la varianza de largo plazo. Ambas ayudan a decidir la [[diferenciacion]] para lograr la [[estacionariedad-en-series-temporales]].

## Formulario

:::formula[Estadístico KPSS]
$$
\eta = \frac{1}{T^2\,\hat{\sigma}^2_{LR}}\sum_{t=1}^{T} S_t^2
$$

- $S_t$: suma acumulada de residuos; $T$: observaciones; $\hat{\sigma}^2_{LR}$: varianza de largo plazo.
:::

:::formula[Varianza de largo plazo de Newey-West]
$$
\hat{\sigma}^2_{LR} = \hat{\gamma}_e(0) + 2\sum_{j=1}^{\ell}\left(1 - \frac{j}{\ell + 1}\right)\hat{\gamma}_e(j)
$$

- $\hat{\gamma}_e(j)$: autocovarianza de los residuos; $\ell$: rezagos de la ventana de Bartlett.
:::
