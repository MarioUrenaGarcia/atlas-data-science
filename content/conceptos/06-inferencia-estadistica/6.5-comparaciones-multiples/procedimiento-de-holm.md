---
id: procedimiento-de-holm
titulo: Procedimiento de Holm
titulo_en: Holm procedure
alias:
  - Holm-Bonferroni
  - método secuencial de Holm
modulo: 6
submodulo: '6.5'
orden: 4
nivel: intermedio
prerrequisitos:
  - correccion-de-bonferroni
etiquetas:
  - inferencia
  - comparaciones múltiples
  - FWER
  - procedimiento secuencial
resumen: >
  Ordena los valores p de menor a mayor y compara el i-ésimo con alfa/(m - i + 1), deteniéndose en el
  primero que no pasa. Controla la FWER como Bonferroni y nunca rechaza menos.
formula: 'p_{(i)} \le \frac{\alpha}{m - i + 1}\quad \text{para } i = 1, \dots, k'
visualizacion:
  componente: MultipleTestingGrid
  parametros:
    modo: ordenados
    pruebas: 20
    nulas: 0.6
    efecto: 3
    procedimiento: holm
referencias:
  - clave: wasserman
  - clave: hastie-esl
publicado: true
---

## Intuición

Bonferroni divide $\alpha$ entre $m$ para todas las pruebas, como si las $m$ nulas pudieran ser verdaderas al mismo tiempo. Holm aprovecha que, una vez rechazada la nula con el valor p más pequeño, solo quedan $m - 1$ candidatas a ser verdaderas. Entonces la segunda prueba se compara con $\alpha/(m - 1)$, la tercera con $\alpha/(m - 2)$, y así sucesivamente.

El procedimiento avanza de la evidencia más fuerte a la más débil y se detiene en el primer valor p que no pasa su umbral; desde ahí, nada más se rechaza. Garantiza lo mismo que Bonferroni, una FWER de a lo más $\alpha$ con cualquier dependencia, pero sus umbrales son más generosos, por lo que nunca pierde y a menudo gana potencia.

## Definición

:::definicion[Procedimiento de Holm]
Se ordenan los valores p, $p_{(1)} \le \dots \le p_{(m)}$, con sus hipótesis $H_{(1)}, \dots, H_{(m)}$. Sea
$$
k = \min\Big\{ i : p_{(i)} > \frac{\alpha}{m - i + 1} \Big\}.
$$
Se rechazan $H_{(1)}, \dots, H_{(k-1)}$; si ningún valor p falla su umbral, se rechazan todas. El valor p ajustado es $\tilde{p}_{(i)} = \max_{j \le i}\min\big(1,\ (m - j + 1)\,p_{(j)}\big)$.
:::

:::teorema[Control de la FWER]
El procedimiento de Holm controla la FWER al nivel $\alpha$ en sentido fuerte, sin suponer independencia.
:::

:::demostracion
Sea $m_0$ el número de nulas verdaderas y sea $j$ el rango de la primera nula verdadera rechazada. Antes de ella hay a lo más $m - m_0$ hipótesis, así que $j \le m - m_0 + 1$ y su umbral cumple $\alpha/(m - j + 1) \le \alpha/m_0$. Hay un falso positivo solo si alguna nula verdadera tiene $p_i \le \alpha/m_0$, y por la desigualdad de Boole eso ocurre con probabilidad a lo más $m_0 \cdot \alpha/m_0 = \alpha$.
:::

:::nota[Qué significa cada símbolo]
- $p_{(i)}$: $i$-ésimo valor p más pequeño; $H_{(i)}$: su hipótesis; $m$: número de pruebas.
- $\alpha$: FWER deseada; $k$: primer rango cuyo valor p no pasa su umbral.
- $\tilde{p}_{(i)}$: valor p ajustado; $m_0$: número de nulas verdaderas; $j$: rango de la primera nula verdadera rechazada.
:::

## Cómo usar la visualización

Los 20 valores p de una familia aparecen ordenados uno por uno. La curva resaltada es el umbral de Holm, $\alpha/(m - i + 1)$, que empieza en $\alpha/m$ y sube hasta $\alpha$. Al terminar, los puntos con borde rojo son los rechazados. Las lecturas comparan cuántas hipótesis rechaza cada procedimiento.

Experimentos sugeridos:

1. Observar dónde termina la racha: el primer punto que queda sobre la curva detiene el procedimiento, aunque algún punto posterior quede debajo.
2. Comparar las lecturas: Holm rechaza al menos tantas hipótesis como Bonferroni.
3. Bajar la proporción de nulas a 0.2: con muchos efectos reales, Holm rechaza bastantes más que Bonferroni.

## Ejemplo

Cinco escuelas comparan el puntaje medio de un examen con la media estatal. Valores p ordenados: 0.003, 0.009, 0.014, 0.04 y 0.32.

1. $i = 1$: $0.003 \le 0.05/5 = 0.010$, se rechaza.
2. $i = 2$: $0.009 \le 0.05/4 = 0.0125$, se rechaza.
3. $i = 3$: $0.014 \le 0.05/3 = 0.0167$, se rechaza.
4. $i = 4$: $0.04 > 0.05/2 = 0.025$: se detiene. Holm rechaza tres; Bonferroni, con umbral 0.010, solo dos.
5. Valores p ajustados de Holm: 0.015, 0.036, 0.042, 0.08 y 0.32.

:::figura[Una familia con muchos efectos reales: la curva de Holm sube con el rango, pero aquí rechaza lo mismo que Bonferroni (4), mientras Benjamini-Hochberg llega a 13; controlar la FWER es exigente.]{componente="MultipleTestingGrid"}
```yaml
modo: ordenados
pruebas: 20
nulas: 0.3
efecto: 2.5
procedimiento: holm
```
:::

## Propiedades

- **Domina a Bonferroni:** su primer umbral coincide con el de Bonferroni y los siguientes son mayores.
- **Válido con cualquier dependencia,** igual que Bonferroni.
- **Procedimiento de bajada (step-down):** empieza por la evidencia más fuerte y se detiene en el primer fallo.
- **Los valores p ajustados son monótonos:** el máximo acumulado garantiza que una hipótesis con menor valor p nunca se rechace después que otra con valor p mayor.

:::figura[Familias de 20 pruebas con Holm: la FWER queda bajo 0.05 y la potencia es al menos la de Bonferroni.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 20
nulas: 0.5
efecto: 3
procedimiento: holm
```
:::

## Errores comunes

- **Seguir probando después del primer fallo.** Un valor p posterior que quede bajo su umbral no se rechaza.
- **Compararlo con el umbral equivocado.** El $i$-ésimo valor p se compara con $\alpha/(m - i + 1)$, no con $i\alpha/m$, que es la regla de Benjamini-Hochberg.
- **Olvidar el máximo acumulado al ajustar.** Sin él, los valores p ajustados pueden dejar de ser monótonos.

:::figura[Pocos efectos reales: Holm se detiene pronto y rechaza casi lo mismo que Bonferroni.]{componente="MultipleTestingGrid"}
```yaml
modo: ordenados
pruebas: 20
nulas: 0.9
efecto: 3
procedimiento: holm
semilla: 7
```
:::

## Conexiones

Mejora la [[correccion-de-bonferroni]] con la misma garantía sobre la [[tasa-de-error-por-familia]]. El [[procedimiento-de-hochberg]] usa los mismos umbrales en sentido inverso, de subida.

## Formulario

:::formula[Umbral de Holm]
$$
p_{(i)} \le \frac{\alpha}{m - i + 1}
$$

- $p_{(i)}$: $i$-ésimo valor p más pequeño; $\alpha$: FWER deseada; $m$: número de pruebas; $i$: rango.
:::

:::formula[Primer fallo]
$$
k = \min\Big\{ i : p_{(i)} > \frac{\alpha}{m - i + 1} \Big\}
$$

- $k$: primer rango que no pasa su umbral; se rechazan las hipótesis de rango menor que $k$.
:::

:::formula[Valor p ajustado de Holm]
$$
\tilde{p}_{(i)} = \max_{j \le i}\,\min\big(1,\ (m - j + 1)\,p_{(j)}\big)
$$

- $\tilde{p}_{(i)}$: valor p ajustado del rango $i$; $p_{(j)}$: valores p ordenados; $m$: número de pruebas; $j$: rangos hasta $i$.
:::
