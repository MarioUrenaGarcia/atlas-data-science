---
id: pronostico-jerarquico-y-reconciliacion
titulo: Pronóstico jerárquico y reconciliación
titulo_en: Hierarchical forecasting and reconciliation
alias:
  - reconciliación de pronósticos
  - bottom-up
  - top-down
  - MinT
modulo: 11
submodulo: '11.8'
orden: 10
nivel: avanzado
prerrequisitos:
  - intervalos-de-pronostico
  - proyeccion-ortogonal
etiquetas:
  - jerarquías
  - coherencia
  - agregación
  - pronóstico
resumen: >
  Cuando las series forman una jerarquía, como ventas por tienda, región y total, los pronósticos deben sumar de forma
  coherente. La reconciliación ajusta los pronósticos de todos los niveles para que cumplan las sumas.
formula: '\tilde{\mathbf{y}} = \mathbf{S}(\mathbf{S}^\top\mathbf{W}^{-1}\mathbf{S})^{-1}\mathbf{S}^\top\mathbf{W}^{-1}\hat{\mathbf{y}}'
visualizacion:
  componente: ForecastViz
  parametros:
    modo: jerarquico
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Una cadena de farmacias pronostica las ventas de cada tienda, de cada región y del total nacional. Si cada pronóstico se hace por separado, casi nunca cuadran: la suma de las tiendas no da la región, y la suma de las regiones no da el total. Para planear compras y presupuestos, los números tienen que ser **coherentes**.

Hay estrategias simples: pronosticar solo las tiendas y sumar (de abajo hacia arriba), o pronosticar el total y repartirlo con proporciones históricas (de arriba hacia abajo). La primera aprovecha el detalle pero las series de tiendas son ruidosas; la segunda es estable pero pierde patrones locales. La **reconciliación óptima** usa los pronósticos de todos los niveles y los ajusta lo mínimo necesario para que sumen bien, dando más peso a los niveles que se pronostican con menos error. Suele mejorar la precisión de todos los niveles a la vez.

## Definición

:::definicion[Reconciliación]
Sea $\mathbf{b}_t$ el vector de series del nivel más bajo y $\mathbf{S}$ la **matriz de suma**, tal que todas las series son $\mathbf{y}_t = \mathbf{S}\mathbf{b}_t$. Dados pronósticos base $\hat{\mathbf{y}}$ de todos los nodos, los pronósticos reconciliados son

$$
\tilde{\mathbf{y}} = \mathbf{S}\mathbf{G}\hat{\mathbf{y}}, \qquad \mathbf{G} = (\mathbf{S}^\top\mathbf{W}^{-1}\mathbf{S})^{-1}\mathbf{S}^\top\mathbf{W}^{-1},
$$

con $\mathbf{W}$ la covarianza de los errores base (método MinT). Con $\mathbf{W} = \mathbf{I}$ es la proyección ortogonal de mínimos cuadrados (OLS). El método de abajo hacia arriba corresponde a $\mathbf{G} = (\mathbf{0} \mid \mathbf{I})$.
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{b}_t$: series del nivel inferior; $\mathbf{y}_t$: todas las series apiladas.
- $\mathbf{S}$: matriz de suma con ceros y unos.
- $\hat{\mathbf{y}}$: pronósticos base; $\tilde{\mathbf{y}}$: reconciliados.
- $\mathbf{G}$: matriz que lleva los pronósticos base al nivel inferior; $\mathbf{W}$: covarianza de los errores base.
:::

## Cómo usar la visualización

Un árbol muestra el total de ventas y tres tiendas, cada nodo con su pronóstico base por suavizamiento exponencial; los pronósticos base no suman. Al reproducir aparecen los reconciliados con el método del selector: de abajo hacia arriba, de arriba hacia abajo con proporciones históricas, OLS o MinT con varianzas de los residuos. Un control vuelve más ruidosa la tienda C; la tabla compara los errores de prueba de cada nivel.

Experimentos sugeridos: hacer muy ruidosa la tienda C y ver cómo MinT le da más ajuste que a las demás; comparar el error del total con cada método.

## Ejemplo

Total $T = A + B$. Pronósticos base: $\hat{T} = 100$, $\hat{A} = 55$, $\hat{B} = 40$ (suman 95, no 100). Con OLS ($\mathbf{W} = \mathbf{I}$):

1. La incoherencia es $100 - 95 = 5$.
2. OLS reparte el ajuste por igual entre las tres ecuaciones: cada componente sube $5/3$ y el total baja $5/3$.
3. Reconciliados: $\tilde{A} = 56.67$, $\tilde{B} = 41.67$, $\tilde{T} = 98.33 = 56.67 + 41.67$.

:::figura[Los pronósticos del ejemplo, total 100 con hijos 55 y 40: OLS los lleva a 56.67 y 41.67, que suman el total reconciliado 98.33.]{componente="ForecastViz"}
```yaml
modo: jerarquico
metodo: ols
base: [100, 55, 40]
```
:::

## Propiedades

- **Coherencia garantizada** por construcción.
- **MinT** minimiza la varianza total de los errores reconciliados entre los métodos lineales insesgados.
- **Mejora habitual** de la precisión en todos los niveles frente a los pronósticos base.

:::figura[Con la tienda C muy ruidosa, MinT le asigna una parte mayor del ajuste, porque su pronóstico base es el menos confiable.]{componente="ForecastViz"}
```yaml
modo: jerarquico
metodo: mint
ruido: 15
```
:::

## Errores comunes

- **Ajustar solo el total** dejando incoherentes los niveles intermedios.
- **Estimar $\mathbf{W}$ completa con pocos datos.** Se usan estimadores con contracción.
- **Reconciliar pronósticos con sesgo.** La reconciliación conserva el sesgo.

## Conexiones

Ajusta los pronósticos con una [[proyeccion-ortogonal]] o generalizada y requiere cuidar los [[intervalos-de-pronostico]] de cada nivel; se relaciona con la combinación de pronósticos.

## Formulario

:::formula[Reconciliación lineal]
$$
\tilde{\mathbf{y}} = \mathbf{S}(\mathbf{S}^\top\mathbf{W}^{-1}\mathbf{S})^{-1}\mathbf{S}^\top\mathbf{W}^{-1}\hat{\mathbf{y}}
$$

- $\mathbf{S}$: matriz de suma; $\mathbf{W}$: covarianza de errores base.
:::

:::formula[Coherencia]
$$
\mathbf{y}_t = \mathbf{S}\mathbf{b}_t
$$

- $\mathbf{b}_t$: series del nivel más bajo.
:::
