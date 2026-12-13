---
id: prueba-de-mcnemar
titulo: Prueba de McNemar
titulo_en: McNemar's test
alias:
  - McNemar
  - prueba para proporciones pareadas
modulo: 6
submodulo: '6.4'
orden: 27
nivel: intermedio
prerrequisitos:
  - prueba-chi-cuadrada-de-independencia
etiquetas:
  - inferencia
  - datos pareados
  - tablas 2 x 2
  - proporciones
resumen: >
  Compara dos proporciones medidas en los mismos sujetos, como antes y después. Solo los pares discordantes,
  los que cambiaron de respuesta, aportan información sobre la diferencia.
formula: '\chi^2 = \frac{(b - c)^2}{b + c} \;\dot\sim\; \chi^2_1'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: conteos
    prueba: mcnemar
    n: 100
    efecto: 0.1
referencias:
  - clave: agresti
publicado: true
---

## Intuición

Se pregunta a 100 personas si apoyan una propuesta antes y después de un debate. Muchas responden lo mismo las dos veces; esas no dicen nada sobre el efecto del debate. Lo informativo son quienes cambiaron: los que pasaron de "no" a "sí" y los que pasaron de "sí" a "no". Si el debate no influyera, los cambios en ambas direcciones serían igual de frecuentes.

La **prueba de McNemar** compara esos dos conteos discordantes. Es la versión para respuestas binarias de la prueba $t$ pareada: cada persona es su propio control, y tratar los dos momentos como grupos independientes ignoraría esa estructura.

## Definición

:::definicion[Prueba de McNemar]
Con $n$ pares de respuestas binarias resumidos en la tabla
$$
\begin{pmatrix} a & b \\ c & d \end{pmatrix}\quad (\text{filas: antes sí/no; columnas: después sí/no}),
$$
la hipótesis $H_0$ de igualdad de las proporciones marginales equivale a $P(\text{sí, no}) = P(\text{no, sí})$, y
$$
\chi^2 = \frac{(b - c)^2}{b + c} \;\dot\sim\; \chi^2_1.
$$
Con pocos discordantes se usa la versión exacta: bajo $H_0$, $b$ es binomial con $b + c$ ensayos y probabilidad 0.5.
:::

:::nota[Qué significa cada símbolo]
- $a$, $d$: pares concordantes (misma respuesta antes y después).
- $b$: pasaron de sí a no; $c$: pasaron de no a sí; $n$: total de pares.
- $\chi^2_1$: ji cuadrada con un grado de libertad.
:::

## Cómo usar la visualización

Cien pares: 40 dicen sí las dos veces, 30 no las dos veces y los cambios son 10 % de sí a no y 20 % de no a sí. La tabla muestra los conteos y el panel derecho el estadístico sobre la ji cuadrada.

Experimentos sugeridos:

1. Observar que solo las celdas fuera de la diagonal cambian el estadístico.
2. Subir los pares a 400: la diferencia de 10 puntos en los cambios se detecta casi siempre.
3. Poner el efecto en 0: los cambios en ambas direcciones se equilibran y se rechaza en cerca del 5 %.

## Ejemplo

Encuesta antes y después: 10 personas cambiaron de sí a no y 4 de no a sí.

1. $\chi^2 = (10 - 4)^2/(10 + 4) = 36/14 = 2.57$.
2. $p = P(\chi^2_1 > 2.57) = 0.109$.
3. Versión exacta: $P(\text{Bin}(14, 0.5) \le 4) \times 2 = 0.18$.
4. Con 14 discordantes, una diferencia de 10 contra 4 no basta para concluir que el debate cambió las opiniones.

:::figura[Sesenta pares con un desequilibrio moderado en los cambios: la prueba rechaza solo a veces.]{componente="HypothesisTestViz"}
```yaml
modo: conteos
prueba: mcnemar
n: 60
efecto: 0.1
```
:::

## Propiedades

- **Solo usa los discordantes** $b$ y $c$.
- **Versión exacta** binomial para pocos discordantes.
- **Corrección de continuidad:** $(|b - c| - 1)^2/(b + c)$, más conservadora.
- **Generalización:** la prueba Q de Cochran extiende la idea a más de dos mediciones.

:::figura[Sin cambio neto y 200 pares: los discordantes se equilibran y el estadístico sigue la ji cuadrada.]{componente="HypothesisTestViz"}
```yaml
modo: conteos
prueba: mcnemar
n: 200
efecto: 0
```
:::

## Errores comunes

- **Usar la ji cuadrada de independencia con datos pareados.** Trata como independientes respuestas del mismo sujeto.
- **Incluir los concordantes en el cálculo.** No aportan información sobre la diferencia.
- **Usar la aproximación con pocos discordantes.** Con $b + c$ pequeño conviene la versión exacta.

:::figura[Un diseño sin emparejamiento: dos grupos independientes de 100 con proporciones 0.3 y 0.4, la misma diferencia de 10 puntos; la prueba de proporciones rechaza en cerca del 30 % de los estudios, frente a 46 % de McNemar con 100 pares.]{componente="HypothesisTestViz"}
```yaml
modo: conteos
prueba: proporciones
n: 100
efecto: 0.1
```
:::

## Conexiones

Es la versión pareada de la [[prueba-chi-cuadrada-de-independencia]] y de la [[prueba-de-proporciones]], análoga a la [[prueba-t-pareada]]. Su versión exacta usa la [[distribucion-binomial]].

## Formulario

:::formula[Estadístico de McNemar]
$$
\chi^2 = \frac{(b - c)^2}{b + c}
$$

- $\chi^2$: estadístico, comparado con $\chi^2_1$; $b$, $c$: pares discordantes en cada dirección.
:::

:::formula[Con corrección de continuidad]
$$
\chi^2_{c} = \frac{(|b - c| - 1)^2}{b + c}
$$

- $\chi^2_c$: estadístico corregido, más conservador con conteos pequeños; $b$, $c$: pares discordantes.
:::

:::formula[Versión exacta]
$$
b \mid (b + c) \sim \text{Binomial}(b + c,\ 0.5)\ \text{bajo}\ H_0
$$

- $b$, $c$: pares discordantes; $\text{Binomial}(b + c,\ 0.5)$: distribución de $b$ dado el total de discordantes cuando $H_0$ es cierta. El valor p se calcula con esta binomial.
:::
