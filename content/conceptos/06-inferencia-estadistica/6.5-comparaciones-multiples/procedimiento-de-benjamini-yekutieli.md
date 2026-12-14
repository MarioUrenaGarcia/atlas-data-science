---
id: procedimiento-de-benjamini-yekutieli
titulo: Procedimiento de Benjamini-Yekutieli
titulo_en: Benjamini-Yekutieli procedure
alias:
  - BY
  - procedimiento BY
modulo: 6
submodulo: '6.5'
orden: 9
nivel: avanzado
prerrequisitos:
  - procedimiento-de-benjamini-hochberg
etiquetas:
  - inferencia
  - comparaciones múltiples
  - FDR
  - dependencia
resumen: >
  Es el procedimiento de Benjamini-Hochberg con alfa dividido entre c(m) = 1 + 1/2 + ... + 1/m. Controla la
  FDR con cualquier dependencia entre las pruebas, a costa de rechazar menos.
formula: 'k = \max\Big\{ i : p_{(i)} \le \frac{i}{m\,c(m)}\,\alpha \Big\},\qquad c(m) = \sum_{j=1}^{m}\frac{1}{j}'
visualizacion:
  componente: MultipleTestingGrid
  parametros:
    modo: ordenados
    pruebas: 20
    nulas: 0.6
    efecto: 3
    procedimiento: benjamini-yekutieli
referencias:
  - clave: hastie-esl
  - clave: murphy
publicado: true
---

## Intuición

Benjamini-Hochberg garantiza la FDR cuando las pruebas son independientes o están positivamente correlacionadas. Hay situaciones en que no se puede asegurar eso: pruebas construidas con los mismos datos de formas que pueden inducir dependencia negativa, o una estructura de dependencia desconocida. Benjamini y Yekutieli mostraron que basta con hacer la recta más baja, dividiendo $\alpha$ entre un factor $c(m)$, para que la garantía valga con cualquier dependencia.

El factor es la suma armónica $1 + 1/2 + \dots + 1/m$, que crece como $\log m$: vale 2.93 con 10 pruebas y 7.49 con 1000. Por eso el procedimiento es mucho más conservador que BH, aunque bastante menos que Bonferroni cuando hay muchos efectos reales.

## Definición

:::definicion[Procedimiento de Benjamini-Yekutieli]
Con los valores p ordenados y $c(m) = \sum_{j=1}^{m} 1/j$, sea
$$
k = \max\Big\{ i : p_{(i)} \le \frac{i}{m\,c(m)}\,\alpha \Big\}.
$$
Se rechazan $H_{(1)}, \dots, H_{(k)}$. El valor p ajustado es el de Benjamini-Hochberg multiplicado por $c(m)$ y truncado en 1.
:::

:::teorema[Control de la FDR con dependencia arbitraria]
Para cualquier estructura de dependencia entre los valores p,
$$
\text{FDR} \le \frac{m_0}{m}\,\alpha \le \alpha.
$$
:::

:::nota[Qué significa cada símbolo]
- $p_{(i)}$: $i$-ésimo valor p más pequeño; $m$: número de pruebas; $\alpha$: FDR deseada; $k$: número de rechazos.
- $c(m)$: suma armónica de 1 a $m$; $j$: índice de la suma.
- $m_0$: número de nulas verdaderas; $\text{FDR}$: tasa de falsos descubrimientos.
:::

## Cómo usar la visualización

Valores p ordenados de 20 pruebas. La recta resaltada es la de Benjamini-Yekutieli, $i\alpha/(m\,c(m))$, con $c(20) = 3.60$; arriba de ella está la de Benjamini-Hochberg. Las lecturas comparan los rechazos de cada procedimiento.

Experimentos sugeridos:

1. Comparar las dos rectas: la de BY tiene $1/c(m)$ de la pendiente de la de BH.
2. Comparar los rechazos: BY nunca rechaza más que BH. En esta familia empatan con 5; con más efectos reales la diferencia crece, como en la figura del ejemplo (6 contra 13).
3. Subir las pruebas a 60: $c(m)$ crece y la recta de BY baja todavía más.

## Ejemplo

Diez estaciones de monitoreo de aire de una ciudad, cuyas mediciones comparten clima y tráfico, por lo que la dependencia entre pruebas es desconocida. Valores p ordenados: 0.0004, 0.0021, 0.004, 0.009, 0.013, 0.020, 0.11, 0.32, 0.55 y 0.81; $\alpha = 0.05$.

1. $c(10) = 1 + 1/2 + \dots + 1/10 = 2.929$.
2. Umbrales: $i \times 0.05/(10 \times 2.929) = 0.001707\,i$: 0.0017, 0.0034, 0.0051, 0.0068, 0.0085, 0.0102, ...
3. Se cumplen los tres primeros ($0.004 \le 0.0051$) y ninguno después ($0.009 > 0.0068$, $0.013 > 0.0085$, $0.020 > 0.0102$): BY rechaza 3.
4. Benjamini-Hochberg, con umbrales $0.005\,i$, rechazaría 6. Valores p ajustados de BY: 0.0117, 0.0308, 0.0391, 0.0659, ...

:::figura[Valores p ordenados de 30 pruebas con muchos efectos: la recta de BY queda muy por debajo de la de BH.]{componente="MultipleTestingGrid"}
```yaml
modo: ordenados
pruebas: 30
nulas: 0.4
efecto: 3
procedimiento: benjamini-yekutieli
```
:::

## Propiedades

- **Válido con cualquier dependencia,** a diferencia de BH.
- **Más conservador que BH** por el factor $c(m) \approx \log m + 0.577$.
- **Bajo independencia es demasiado estricto:** la FDR real queda muy por debajo de $\alpha$.
- **Sigue siendo de subida** y adaptativo a la cantidad de señal.

:::figura[Familias de 50 pruebas independientes con BY: la FDR estimada queda muy por debajo de 0.05, señal de lo conservador que es cuando no hace falta.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 50
nulas: 0.8
efecto: 3
procedimiento: benjamini-yekutieli
```
:::

## Errores comunes

- **Usarlo por defecto.** Si las pruebas son independientes o positivamente dependientes, BH es válido y más potente.
- **Confundir $c(m)$ con $m$.** El factor es la suma armónica, mucho menor que $m$.
- **Pensar que controla la FWER.** Controla la FDR, igual que BH.

:::figura[Las mismas familias de 50 pruebas con BH: la FDR estimada se acerca a 0.04 y la potencia es mayor que con BY.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 50
nulas: 0.8
efecto: 3
procedimiento: benjamini-hochberg
semilla: 15
```
:::

## Conexiones

Es la versión robusta a la dependencia del [[procedimiento-de-benjamini-hochberg]] para controlar la [[tasa-de-falsos-descubrimientos]].

## Formulario

:::formula[Regla de Benjamini-Yekutieli]
$$
k = \max\Big\{ i : p_{(i)} \le \frac{i}{m\,c(m)}\,\alpha \Big\}
$$

- $k$: número de rechazos; $p_{(i)}$: $i$-ésimo valor p más pequeño; $m$: número de pruebas; $c(m)$: suma armónica; $\alpha$: FDR deseada; $i$: rango.
:::

:::formula[Suma armónica]
$$
c(m) = \sum_{j=1}^{m}\frac{1}{j} \approx \log m + 0.577
$$

- $c(m)$: factor de corrección; $m$: número de pruebas; $j$: índice de la suma; $\log$: logaritmo natural; 0.577: constante de Euler-Mascheroni, aproximada.
:::

:::formula[Valor p ajustado de BY]
$$
\tilde{p}^{\,\text{BY}}_{(i)} = \min\big(1,\ c(m)\,\tilde{p}^{\,\text{BH}}_{(i)}\big)
$$

- $\tilde{p}^{\,\text{BY}}_{(i)}$, $\tilde{p}^{\,\text{BH}}_{(i)}$: valores p ajustados de BY y de BH para el rango $i$; $c(m)$: suma armónica.
:::
