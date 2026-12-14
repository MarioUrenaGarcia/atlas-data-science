---
id: rendimientos-simples-y-logaritmicos
titulo: Rendimientos simples y logarítmicos
titulo_en: Simple and log returns
alias:
  - rendimiento logarítmico
  - log-rendimiento
  - retorno
modulo: 11
submodulo: '11.5'
orden: 1
nivel: avanzado
prerrequisitos:
  - serie-temporal
  - funcion-exponencial-y-logaritmo-natural
etiquetas:
  - finanzas
  - rendimientos
  - transformaciones
  - volatilidad
resumen: >
  El rendimiento simple mide el cambio porcentual de un precio; el logarítmico es el logaritmo del cociente de precios.
  Los logarítmicos se suman en el tiempo y los simples se promedian entre activos de un portafolio.
formula: 'R_t = \frac{P_t - P_{t-1}}{P_{t-1}},\qquad r_t = \log\frac{P_t}{P_{t-1}} = \log(1 + R_t)'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: rendimientos
    volatilidad: 2
referencias:
  - clave: tsay
publicado: true
---

## Intuición

El precio de una acción no es estacionario: sube y baja sin volver a un nivel fijo, y una variación de 10 pesos significa algo muy distinto si la acción vale 50 o 5000. Por eso en finanzas se analizan los **rendimientos**, el cambio relativo del precio. Un rendimiento simple del 2 % dice que el precio subió 2 % respecto al día anterior.

El **rendimiento logarítmico** es el logaritmo del cociente de precios. Para cambios pequeños es casi igual al simple: 2 % simple es 1.98 % logarítmico. Su ventaja es que se suma en el tiempo: el rendimiento logarítmico de una semana es la suma de los cinco diarios, mientras que los simples se componen multiplicando. Además, es simétrico: subir 10 % y luego bajar 10 % no deja el precio igual, pero subir y bajar el mismo rendimiento logarítmico sí. El rendimiento simple tiene a cambio la ventaja de promediarse entre activos: el de un portafolio es la media ponderada de los simples de sus componentes.

## Definición

:::definicion[Rendimientos]
Con precios $P_t$, el **rendimiento simple** y el **logarítmico** del periodo $t$ son

$$
R_t = \frac{P_t - P_{t-1}}{P_{t-1}}, \qquad r_t = \log\frac{P_t}{P_{t-1}} = \log(1 + R_t).
$$

A lo largo de $k$ periodos,

$$
1 + R_t[k] = \prod_{j=0}^{k-1}(1 + R_{t-j}), \qquad r_t[k] = \sum_{j=0}^{k-1} r_{t-j}.
$$

Para un portafolio con pesos $w_i$, $R_{p,t} = \sum_i w_i R_{i,t}$; esa igualdad no vale para los logarítmicos.
:::

:::nota[Qué significa cada símbolo]
- $P_t$: precio al cierre del periodo $t$ (con dividendos si se incluyen).
- $R_t$: rendimiento simple; $r_t$: rendimiento logarítmico.
- $R_t[k]$, $r_t[k]$: rendimientos acumulados en $k$ periodos.
- $w_i$: peso del activo $i$ en el portafolio; $R_{p,t}$: rendimiento del portafolio.
:::

## Cómo usar la visualización

Arriba se ve el precio de un activo simulado con la volatilidad diaria del control; abajo, sus rendimientos simples (línea continua) y logarítmicos (línea punteada) superpuestos. Al reproducir, los periodos se agregan por tramos y el encabezado calcula los dos rendimientos del último periodo. Las lecturas comparan el cambio real del precio con el producto de los factores $1 + R_t$, con la suma de los rendimientos simples y con la suma de los logarítmicos.

Experimentos sugeridos: con volatilidad del 1 %, ver que las dos curvas casi coinciden; subirla al 10 % y observar que el rendimiento logarítmico queda siempre por debajo del simple; comprobar que la suma de los simples se aleja del cambio real.

## Ejemplo

Un precio pasa de 100 a 110 y luego a 99.

1. Rendimientos simples: $+10\,\%$ y $-10\,\%$. Su suma es 0, pero el precio bajó 1 %.
2. Logarítmicos: $\log 1.1 = 0.0953$ y $\log(99/110) = -0.1054$. Suma: $-0.0101$.
3. Comprobación: $\log(99/100) = -0.0101$. Los logarítmicos se suman correctamente.

:::figura[Los precios del ejemplo, 100, 110 y 99: rendimientos simples de 10 % y -10 %, logarítmicos de 0.0953 y -0.1054, y suma logarítmica -0.0101 igual a log(99/100).]{componente="TimeSeriesDecomposer"}
```yaml
modo: rendimientos
precios: [100, 110, 99]
```
:::

## Propiedades

- **Aproximación.** $r_t \approx R_t - R_t^2/2$ para rendimientos pequeños; siempre $r_t \le R_t$.
- **Rango.** $R_t \ge -1$, mientras que $r_t$ puede tomar cualquier valor real.
- **Normalidad.** Si los $r_t$ son normales, el precio es lognormal.

:::figura[Con volatilidad diaria del 12 % las dos líneas se separan: cada rendimiento logarítmico queda por debajo del simple, más cuanto mayor es el movimiento.]{componente="TimeSeriesDecomposer"}
```yaml
modo: rendimientos
volatilidad: 12
```
:::

## Errores comunes

- **Sumar rendimientos simples a lo largo del tiempo.** Se compone multiplicando $(1 + R)$.
- **Promediar rendimientos logarítmicos entre activos.** El rendimiento del portafolio usa los simples.
- **Comparar volatilidades de rendimientos simples y logarítmicos de periodos largos.** Difieren cuando los rendimientos son grandes.

## Conexiones

Transforma una [[serie-temporal]] de precios con la [[funcion-exponencial-y-logaritmo-natural|función logaritmo natural]] en una serie casi estacionaria, base de los [[hechos-estilizados-de-series-financieras]] y de los modelos de [[heterocedasticidad-condicional]].

## Formulario

:::formula[Rendimiento simple]
$$
R_t = \frac{P_t - P_{t-1}}{P_{t-1}}
$$

- $P_t$: precio en $t$.
:::

:::formula[Rendimiento logarítmico]
$$
r_t = \log\frac{P_t}{P_{t-1}} = \log(1 + R_t)
$$

- $\log$: logaritmo natural.
:::

:::formula[Agregación en el tiempo]
$$
r_t[k] = \sum_{j=0}^{k-1} r_{t-j}, \qquad 1 + R_t[k] = \prod_{j=0}^{k-1}(1 + R_{t-j})
$$

- $k$: número de periodos acumulados.
:::
